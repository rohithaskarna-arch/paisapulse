import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import {
  addDaysISO,
  addMonthsISO,
  formatDateIST,
  getMonthEnd,
  getMonthStart,
  monthKey,
  monthLabel,
  nowIso,
  todayIST,
} from "@/lib/date";
import { formatINR, percentage } from "@/lib/money";
import {
  getBudgetProgress,
  getCategoryBreakdown,
  getDailyReport,
  getMonthlyTotals,
} from "@/lib/finance";
import { sendEmail } from "@/lib/email";
import { maybeSendPush } from "@/lib/push";
import type {
  NotificationRow,
  PreferencesRow,
  ProfileRow,
} from "@/lib/types";

export interface NotificationInput {
  type: string;
  title: string;
  body: string;
  dedupeKey?: string;
  channel?: "in_app" | "email" | "push";
  metadata?: Record<string, unknown>;
  scheduledFor?: string;
  status?: "scheduled" | "sent" | "read" | "failed";
}

export function createNotification(
  userId: string,
  input: NotificationInput,
): { created: boolean; id: string } {
  const db = getDb();
  const id = randomUUID();
  const now = nowIso();
  const result = db
    .prepare(
      `INSERT OR IGNORE INTO notifications (
         id, user_id, type, title, body, channel, status, scheduled_for,
         sent_at, read_at, metadata, dedupe_key, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
    )
    .run(
      id,
      userId,
      input.type,
      input.title,
      input.body,
      input.channel ?? "in_app",
      input.status ?? "sent",
      input.scheduledFor ?? null,
      input.status === "scheduled" ? null : now,
      input.metadata ? JSON.stringify(input.metadata) : null,
      input.dedupeKey ?? null,
      now,
    );
  if (result.changes > 0 && (input.status ?? "sent") !== "scheduled") {
    maybeSendPush(userId, {
      title: input.title,
      body: input.body,
      url: "/notifications",
      tag: input.dedupeKey ?? `paisapulse:${id}`,
    });
  }
  return { created: result.changes > 0, id };
}

export function getNotifications(userId: string, limit = 50): NotificationRow[] {
  return getDb()
    .prepare(
      `SELECT * FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(userId, limit) as NotificationRow[];
}

export function getUnreadNotificationCount(userId: string): number {
  const row = getDb()
    .prepare(
      "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL",
    )
    .get(userId) as { count: number };
  return row.count;
}

export function markNotificationRead(userId: string, id: string): void {
  getDb()
    .prepare(
      "UPDATE notifications SET read_at = ?, status = 'read' WHERE id = ? AND user_id = ?",
    )
    .run(nowIso(), id, userId);
}

export function markAllNotificationsRead(userId: string): void {
  getDb()
    .prepare(
      "UPDATE notifications SET read_at = ?, status = 'read' WHERE user_id = ? AND read_at IS NULL",
    )
    .run(nowIso(), userId);
}

function getUserContext(userId: string): {
  profile: ProfileRow;
  preferences: PreferencesRow;
  email: string;
  name: string;
} | null {
  const row = getDb()
    .prepare(
      `SELECT
         u.email, u.name,
         p.*,
         pref.morning_budget_enabled, pref.morning_time,
         pref.nightly_report_enabled, pref.nightly_time,
         pref.weekly_report_enabled, pref.monthly_report_enabled,
         pref.budget_alerts_enabled, pref.email_enabled, pref.push_enabled,
         pref.quiet_hours_start, pref.quiet_hours_end,
         pref.updated_at AS pref_updated_at
       FROM users u
       JOIN profiles p ON p.user_id = u.id
       JOIN user_preferences pref ON pref.user_id = u.id
       WHERE u.id = ?`,
    )
    .get(userId) as
    | (ProfileRow & PreferencesRow & { email: string; name: string; pref_updated_at: string })
    | undefined;
  if (!row) return null;
  return {
    email: row.email,
    name: row.name,
    profile: {
      ...row,
      updated_at: row.updated_at,
    },
    preferences: {
      ...row,
      updated_at: row.pref_updated_at,
    },
  };
}

export function refreshDailySummary(
  userId: string,
  date: string,
  profile: ProfileRow,
): void {
  const report = getDailyReport(userId, profile, date);
  getDb()
    .prepare(
      `INSERT INTO daily_summaries (
         user_id, date, budget_paise, spent_paise, income_paise,
         transaction_count, generated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, date) DO UPDATE SET
         budget_paise = excluded.budget_paise,
         spent_paise = excluded.spent_paise,
         income_paise = excluded.income_paise,
         transaction_count = excluded.transaction_count,
         generated_at = excluded.generated_at`,
    )
    .run(
      userId,
      date,
      report.budgetPaise,
      report.spentPaise,
      0,
      report.transactionCount,
      nowIso(),
    );
}

export async function generateNightlyReport(
  userId: string,
  date = todayIST(),
): Promise<{ created: boolean; report: ReturnType<typeof getDailyReport> | null }> {
  const context = getUserContext(userId);
  if (!context) return { created: false, report: null };
  const report = getDailyReport(userId, context.profile, date);
  refreshDailySummary(userId, date, context.profile);

  const over = report.spentPaise > report.budgetPaise;
  const body = [
    `Daily budget: ${formatINR(report.budgetPaise)}`,
    `Total spent: ${formatINR(report.spentPaise)}`,
    over
      ? `Over budget by: ${formatINR(report.spentPaise - report.budgetPaise)}`
      : `Kept aside: ${formatINR(report.budgetPaise - report.spentPaise)}`,
    "",
    ...report.breakdown
      .slice(0, 5)
      .map((item) => `${item.name}: ${formatINR(item.amountPaise)}`),
    "",
    ...report.observations,
    "",
    report.closingLine,
  ].join("\n");

  const dedupeKey = `nightly:${userId}:${date}`;
  const { created } = createNotification(userId, {
    type: "nightly_report",
    title: "Your daily financial recap",
    body,
    dedupeKey,
    metadata: {
      date,
      spentPaise: report.spentPaise,
      budgetPaise: report.budgetPaise,
      overBudgetPaise: report.overBudgetPaise,
    },
  });

  if (created && context.preferences.email_enabled) {
    await sendEmail({
      to: context.email,
      subject: `Your PaisaPulse recap for ${formatDateIST(date)}`,
      text: body,
    });
  }
  return { created, report };
}

export async function generateMorningBudget(
  userId: string,
): Promise<{ created: boolean }> {
  const context = getUserContext(userId);
  if (!context) return { created: false };
  const today = todayIST();
  const report = getDailyReport(userId, context.profile, today);
  const body = `Today’s spending budget is ${formatINR(report.budgetPaise)}. You’ve spent ${formatINR(report.spentPaise)} so far. ${
    report.remainingPaise >= 0
      ? `${formatINR(report.remainingPaise)} is still available for the rest of today.`
      : `You’re ${formatINR(Math.abs(report.remainingPaise))} over today’s budget — a fresh start is always one day away.`
  }`;
  const { created } = createNotification(userId, {
    type: "morning_budget",
    title: "Your budget for today",
    body,
    dedupeKey: `morning:${userId}:${today}`,
    metadata: { date: today, budgetPaise: report.budgetPaise },
  });
  if (created && context.preferences.email_enabled) {
    await sendEmail({
      to: context.email,
      subject: "Today’s PaisaPulse budget",
      text: body,
    });
  }
  return { created };
}

export async function generateWeeklyReport(
  userId: string,
): Promise<{ created: boolean }> {
  const context = getUserContext(userId);
  if (!context) return { created: false };
  const today = todayIST();
  const weekStart = addDaysISO(today, -6);
  const previousStart = addDaysISO(today, -13);
  const previousEnd = addDaysISO(today, -7);
  const db = getDb();
  const current = db
    .prepare(
      `SELECT COALESCE(SUM(amount_paise), 0) AS total, COUNT(*) AS count
       FROM transactions
       WHERE user_id = ? AND type = 'expense' AND deleted_at IS NULL
         AND occurred_on BETWEEN ? AND ?`,
    )
    .get(userId, weekStart, today) as { total: number; count: number };
  const previous = db
    .prepare(
      `SELECT COALESCE(SUM(amount_paise), 0) AS total
       FROM transactions
       WHERE user_id = ? AND type = 'expense' AND deleted_at IS NULL
         AND occurred_on BETWEEN ? AND ?`,
    )
    .get(userId, previousStart, previousEnd) as { total: number };
  const categories = getCategoryBreakdown(userId, weekStart, today);
  const top = categories[0];
  const delta =
    previous.total > 0
      ? ((current.total - previous.total) / previous.total) * 100
      : 0;
  const body = [
    `You spent ${formatINR(current.total)} across ${current.count} transactions this week.`,
    top ? `Your largest category was ${top.name} at ${formatINR(top.amountPaise)}.` : "",
    previous.total > 0
      ? `That’s ${Math.abs(Math.round(delta))}% ${delta >= 0 ? "more" : "less"} than the week before.`
      : "",
    "",
    "One small idea for next week: set a category budget on the area that surprised you most.",
  ]
    .filter(Boolean)
    .join("\n");
  const { created } = createNotification(userId, {
    type: "weekly_report",
    title: "Your week in money",
    body,
    dedupeKey: `weekly:${userId}:${today}`,
    metadata: { weekStart, spentPaise: current.total },
  });
  if (created && context.preferences.email_enabled) {
    await sendEmail({ to: context.email, subject: "Your PaisaPulse week", text: body });
  }
  return { created };
}

export async function generateMonthlyReport(
  userId: string,
): Promise<{ created: boolean }> {
  const context = getUserContext(userId);
  if (!context) return { created: false };
  const month = monthKey(todayIST());
  const totals = getMonthlyTotals(userId, month);
  const categories = getCategoryBreakdown(
    userId,
    getMonthStart(month),
    getMonthEnd(month),
  );
  const top = categories[0];
  const saved = Math.max(0, context.profile.monthly_income_paise - totals.spent);
  const body = [
    `${monthLabel(month)} at a glance`,
    `Spent: ${formatINR(totals.spent)}`,
    `Income: ${formatINR(context.profile.monthly_income_paise)}`,
    `Saved: ${formatINR(saved)}`,
    top ? `Biggest category: ${top.name} (${formatINR(top.amountPaise)})` : "",
    "",
    saved >= context.profile.savings_target_paise
      ? "You met your savings target. That’s worth pausing for."
      : "You’re building the habit. A small adjustment next month can close the gap.",
  ]
    .filter(Boolean)
    .join("\n");
  const { created } = createNotification(userId, {
    type: "monthly_report",
    title: "Your monthly money story",
    body,
    dedupeKey: `monthly:${userId}:${month}`,
    metadata: { month, spentPaise: totals.spent },
  });
  if (created && context.preferences.email_enabled) {
    await sendEmail({
      to: context.email,
      subject: `Your PaisaPulse ${monthLabel(month)} summary`,
      text: body,
    });
  }
  return { created };
}

export function evaluateBudgetAlerts(
  userId: string,
  categoryId: string,
  month = monthKey(todayIST()),
): void {
  const context = getUserContext(userId);
  if (!context || !context.preferences.budget_alerts_enabled) return;
  const progress = getBudgetProgress(userId, month).find(
    (item) => item.budget.category_id === categoryId,
  );
  if (!progress) return;
  const thresholds = Array.from(
    new Set([
      progress.budget.warn_threshold,
      progress.budget.alert_threshold,
      100,
    ]),
  ).sort((a, b) => a - b);
  const utilization = Math.round(progress.utilization);
  const crossed = thresholds.filter((threshold) => utilization >= threshold);
  if (crossed.length === 0) return;
  const highest = crossed[crossed.length - 1];
  const friendly =
    highest >= 100
      ? "You’ve crossed this category budget. No judgement — awareness is the first win."
      : highest >= progress.budget.alert_threshold
        ? "This category is almost at its limit. A gentle heads-up before the next spend."
        : "You’re 70% through this category budget. Plenty of room, just keeping you posted.";
  createNotification(userId, {
    type: "budget_alert",
    title: `${progress.budget.category_name} budget is ${utilization}% used`,
    body: `${friendly}\n\nSpent ${formatINR(progress.spentPaise)} of ${formatINR(progress.budget.amount_paise)}. ${progress.remainingPaise >= 0 ? `${formatINR(progress.remainingPaise)} remains.` : `${formatINR(Math.abs(progress.remainingPaise))} over.`}`,
    dedupeKey: `budget:${progress.budget.id}:${highest}:${month}`,
    metadata: {
      categoryId,
      threshold: highest,
      utilization,
      month,
    },
  });
}

export function buildBudgetSummary(userId: string): string {
  const progress = getBudgetProgress(userId);
  if (progress.length === 0) return "No category budgets set yet.";
  return progress
    .slice(0, 5)
    .map(
      (item) =>
        `${item.budget.category_name}: ${Math.round(item.utilization)}% used (${formatINR(item.spentPaise)} of ${formatINR(item.budget.amount_paise)})`,
    )
    .join("\n");
}

export function formatCategoryShare(
  categoryId: string,
  userId: string,
  start: string,
  end: string,
): number {
  const categories = getCategoryBreakdown(userId, start, end);
  const total = categories.reduce((sum, item) => sum + item.amountPaise, 0);
  const category = categories.find((item) => item.categoryId === categoryId);
  return percentage(category?.amountPaise ?? 0, total);
}
