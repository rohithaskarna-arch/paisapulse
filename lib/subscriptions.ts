import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import { addDaysISO, diffDays, nowIso, todayIST } from "@/lib/date";
import { normalizeMerchant } from "@/lib/utils";
import type { SubscriptionRow } from "@/lib/types";

interface DetectionGroup {
  merchant: string;
  normalized: string;
  dates: string[];
  amounts: number[];
  categoryId: string | null;
}

const FREQUENCY_DAYS = {
  weekly: 7,
  monthly: 30,
  quarterly: 91,
  yearly: 365,
} as const;

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[middle - 1] + sorted[middle]) / 2)
    : sorted[middle];
}

function inferFrequency(intervalDays: number): SubscriptionRow["frequency"] | null {
  if (intervalDays >= 5 && intervalDays <= 10) return "weekly";
  if (intervalDays >= 24 && intervalDays <= 37) return "monthly";
  if (intervalDays >= 78 && intervalDays <= 105) return "quarterly";
  if (intervalDays >= 330 && intervalDays <= 400) return "yearly";
  return null;
}

export function detectSubscriptions(
  userId: string,
  options: { persist?: boolean } = {},
): { detected: number; candidates: SubscriptionRow[] } {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT merchant, amount_paise, occurred_on, category_id
       FROM transactions
       WHERE user_id = ? AND type = 'expense' AND deleted_at IS NULL
         AND occurred_on >= ?
       ORDER BY occurred_on ASC`,
    )
    .all(userId, addDaysISO(todayIST(), -400)) as Array<{
    merchant: string;
    amount_paise: number;
    occurred_on: string;
    category_id: string;
  }>;

  const groups = new Map<string, DetectionGroup>();
  for (const row of rows) {
    const normalized = normalizeMerchant(row.merchant);
    if (!normalized) continue;
    const group = groups.get(normalized) ?? {
      merchant: row.merchant,
      normalized,
      dates: [],
      amounts: [],
      categoryId: row.category_id,
    };
    group.merchant = row.merchant;
    group.categoryId = row.category_id;
    group.dates.push(row.occurred_on);
    group.amounts.push(row.amount_paise);
    groups.set(normalized, group);
  }

  const candidates: SubscriptionRow[] = [];
  const today = todayIST();

  for (const group of groups.values()) {
    const uniqueDates = Array.from(new Set(group.dates)).sort();
    // A single charge is never enough to call something a subscription.
    if (uniqueDates.length < 2) continue;
    const intervals: number[] = [];
    for (let index = 1; index < uniqueDates.length; index += 1) {
      intervals.push(diffDays(uniqueDates[index], uniqueDates[index - 1]));
    }
    const typicalInterval = median(intervals);
    const frequency = inferFrequency(typicalInterval);
    if (!frequency) continue;

    const typicalAmount = median(group.amounts);
    if (typicalAmount <= 0) continue;
    const amountDeviation =
      group.amounts.reduce(
        (sum, amount) => sum + Math.abs(amount - typicalAmount),
        0,
      ) / group.amounts.length;
    if (amountDeviation > typicalAmount * 0.25) continue;

    const intervalDeviation =
      intervals.reduce(
        (sum, interval) => sum + Math.abs(interval - typicalInterval),
        0,
      ) / intervals.length;
    if (intervalDeviation > 12) continue;

    const lastSeen = uniqueDates[uniqueDates.length - 1];
    const firstSeen = uniqueDates[0];
    const nextExpected = addDaysISO(lastSeen, FREQUENCY_DAYS[frequency]);
    const expectedAndGrace = addDaysISO(nextExpected, 14);
    const forgotten = expectedAndGrace < today;

    let confidence = uniqueDates.length >= 3 ? 88 : 66;
    confidence += amountDeviation < typicalAmount * 0.02 ? 5 : 0;
    confidence += intervalDeviation <= 3 ? 5 : 0;
    confidence = Math.min(99, confidence);

    const existing = db
      .prepare(
        "SELECT status FROM subscriptions WHERE user_id = ? AND normalized_merchant = ?",
      )
      .get(userId, group.normalized) as { status: string } | undefined;
    const status: SubscriptionRow["status"] =
      existing?.status === "cancelled"
        ? "cancelled"
        : forgotten
          ? "forgotten"
          : "active";

    const row: SubscriptionRow = {
      id: existing
        ? (
            db
              .prepare(
                "SELECT id FROM subscriptions WHERE user_id = ? AND normalized_merchant = ?",
              )
              .get(userId, group.normalized) as { id: string }
          ).id
        : randomUUID(),
      user_id: userId,
      merchant: group.merchant,
      normalized_merchant: group.normalized,
      amount_paise: typicalAmount,
      frequency,
      next_expected_date: nextExpected,
      last_seen_date: lastSeen,
      first_seen_date: firstSeen,
      confidence,
      status,
      category_id: group.categoryId,
      transaction_count: uniqueDates.length,
      source: "detected",
      is_demo: 0,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    candidates.push(row);

    if (options.persist !== false && existing?.status !== "cancelled") {
      db.prepare(
        `INSERT INTO subscriptions (
           id, user_id, merchant, normalized_merchant, amount_paise, frequency,
           next_expected_date, last_seen_date, first_seen_date, confidence,
           status, category_id, transaction_count, source, is_demo,
           created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'detected', 0, ?, ?)
         ON CONFLICT(user_id, normalized_merchant) DO UPDATE SET
           merchant = excluded.merchant,
           amount_paise = excluded.amount_paise,
           frequency = excluded.frequency,
           next_expected_date = excluded.next_expected_date,
           last_seen_date = excluded.last_seen_date,
           first_seen_date = excluded.first_seen_date,
           confidence = excluded.confidence,
           status = excluded.status,
           category_id = excluded.category_id,
           transaction_count = excluded.transaction_count,
           updated_at = excluded.updated_at`,
      ).run(
        row.id,
        row.user_id,
        row.merchant,
        row.normalized_merchant,
        row.amount_paise,
        row.frequency,
        row.next_expected_date,
        row.last_seen_date,
        row.first_seen_date,
        row.confidence,
        row.status,
        row.category_id,
        row.transaction_count,
        row.created_at,
        row.updated_at,
      );
    }
  }

  return { detected: candidates.length, candidates };
}

export function getSubscriptions(userId: string): SubscriptionRow[] {
  return getDb()
    .prepare(
      `SELECT s.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
       FROM subscriptions s
       LEFT JOIN categories c ON c.id = s.category_id
       WHERE s.user_id = ?
       ORDER BY
         CASE s.status WHEN 'active' THEN 0 WHEN 'forgotten' THEN 1 ELSE 2 END,
         s.next_expected_date ASC`,
    )
    .all(userId) as SubscriptionRow[];
}

export function getSubscriptionSummary(userId: string): {
  active: number;
  forgotten: number;
  monthlyPaise: number;
  yearlyPaise: number;
  forgottenYearlyPaise: number;
} {
  const subscriptions = getSubscriptions(userId);
  let monthly = 0;
  let forgottenYearly = 0;
  for (const subscription of subscriptions) {
    if (subscription.status === "cancelled") continue;
    const monthlyAmount =
      subscription.frequency === "weekly"
        ? Math.round((subscription.amount_paise * 52) / 12)
        : subscription.frequency === "quarterly"
          ? Math.round(subscription.amount_paise / 3)
          : subscription.frequency === "yearly"
            ? Math.round(subscription.amount_paise / 12)
            : subscription.amount_paise;
    if (subscription.status === "active") monthly += monthlyAmount;
    if (subscription.status === "forgotten") {
      forgottenYearly += monthlyAmount * 12;
    }
  }
  return {
    active: subscriptions.filter((item) => item.status === "active").length,
    forgotten: subscriptions.filter((item) => item.status === "forgotten").length,
    monthlyPaise: monthly,
    yearlyPaise: monthly * 12,
    forgottenYearlyPaise: forgottenYearly,
  };
}

export function setSubscriptionStatus(
  userId: string,
  id: string,
  status: SubscriptionRow["status"],
): boolean {
  const result = getDb()
    .prepare(
      "UPDATE subscriptions SET status = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    )
    .run(status, nowIso(), id, userId);
  return result.changes > 0;
}
