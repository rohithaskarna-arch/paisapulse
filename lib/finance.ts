import "server-only";

import { getDb } from "@/lib/db";
import {
  addDaysISO,
  daysInMonthFor,
  daysLeftInMonth,
  getMonthEnd,
  getMonthStart,
  lastMonths,
  monthKey,
  monthLabel,
  salaryCycleDays,
  shortMonthLabel,
  todayIST,
} from "@/lib/date";
import {
  clampPercent,
  formatINR,
  percentage,
  savingsRate,
} from "@/lib/money";
import type {
  BankAccountRow,
  BudgetRow,
  CategoryBreakdown,
  CategoryRow,
  ProfileRow,
  TransactionRow,
  TransactionType,
} from "@/lib/types";
import { normalizeMerchant } from "@/lib/utils";

export interface BudgetMath {
  monthlyIncomePaise: number;
  savingsTargetPaise: number;
  monthlySpendingBudgetPaise: number;
  dailyBudgetPaise: number;
  divisor: number;
  method: ProfileRow["budget_method"];
  methodLabel: string;
}

export interface DailyBudgetStatus {
  budgetPaise: number;
  spentPaise: number;
  remainingPaise: number;
  utilization: number;
  status: "within" | "approaching" | "over";
  statusLabel: string;
  message: string;
}

export interface DailyReport {
  date: string;
  label: string;
  budgetPaise: number;
  spentPaise: number;
  remainingPaise: number;
  overBudgetPaise: number;
  transactionCount: number;
  breakdown: CategoryBreakdown[];
  observations: string[];
  biggestExpense: TransactionRow | null;
  closingLine: string;
}

export interface BudgetProgress {
  budget: BudgetRow;
  spentPaise: number;
  remainingPaise: number;
  utilization: number;
  status: "healthy" | "watch" | "near" | "over";
  statusLabel: string;
  crossedThreshold: 70 | 90 | 100 | null;
}

export interface DashboardData {
  budgetMath: BudgetMath;
  daily: DailyBudgetStatus;
  todaySpentPaise: number;
  monthSpentPaise: number;
  monthIncomePaise: number;
  remainingMonthlyPaise: number;
  monthlyUtilization: number;
  savingsPaise: number;
  savingsProgress: number;
  daysLeft: number;
  transactionCount: number;
  categoryBreakdown: CategoryBreakdown[];
  recentTransactions: TransactionRow[];
  trend: Array<{ date: string; spentPaise: number; budgetPaise: number }>;
  lastNight: DailyReport;
  budgetAlerts: BudgetProgress[];
  safeToSpendPaise: number;
  topCategory: CategoryBreakdown | null;
}

export interface AnalyticsData {
  from: string;
  to: string;
  totalSpentPaise: number;
  totalIncomePaise: number;
  averageDailyPaise: number;
  savingsRate: number;
  mostExpensiveDay: { date: string; spentPaise: number } | null;
  categoryBreakdown: CategoryBreakdown[];
  dailyTrend: Array<{ date: string; label: string; spentPaise: number; incomePaise: number }>;
  weeklyTrend: Array<{ week: string; label: string; spentPaise: number }>;
  monthlyTrend: Array<{
    month: string;
    label: string;
    incomePaise: number;
    spentPaise: number;
  }>;
  merchants: Array<{
    merchant: string;
    spentPaise: number;
    count: number;
    percentage: number;
  }>;
  recurringMonthlyPaise: number;
  recurringYearlyPaise: number;
}

export function getBudgetMath(
  profile: ProfileRow,
  date = todayIST(),
): BudgetMath {
  const monthlyIncomePaise = profile.monthly_income_paise;
  const savingsTargetPaise = profile.savings_target_paise;
  const monthlySpendingBudgetPaise = Math.max(
    0,
    monthlyIncomePaise - savingsTargetPaise,
  );

  let divisor = 30;
  let methodLabel = "30-day month";
  if (profile.budget_method === "days_in_month") {
    divisor = daysInMonthFor(monthKey(date));
    methodLabel = `${divisor} days this month`;
  } else if (profile.budget_method === "salary_cycle") {
    divisor = salaryCycleDays(profile.salary_credit_day, date);
    methodLabel = `${divisor}-day salary cycle`;
  }

  return {
    monthlyIncomePaise,
    savingsTargetPaise,
    monthlySpendingBudgetPaise,
    dailyBudgetPaise: Math.round(monthlySpendingBudgetPaise / Math.max(1, divisor)),
    divisor,
    method: profile.budget_method,
    methodLabel,
  };
}

export function getDailyBudgetStatus(
  budgetPaise: number,
  spentPaise: number,
): DailyBudgetStatus {
  const remainingPaise = budgetPaise - spentPaise;
  const utilization = percentage(spentPaise, budgetPaise);
  if (spentPaise > budgetPaise) {
    return {
      budgetPaise,
      spentPaise,
      remainingPaise,
      utilization,
      status: "over",
      statusLabel: "Over daily budget",
      message: "Today tipped over budget. No guilt — tomorrow is a fresh start.",
    };
  }
  if (utilization >= 80) {
    return {
      budgetPaise,
      spentPaise,
      remainingPaise,
      utilization,
      status: "approaching",
      statusLabel: "Approaching budget",
      message: "You’re near today’s budget. Spend with a little extra intention.",
    };
  }
  return {
    budgetPaise,
    spentPaise,
    remainingPaise,
    utilization,
    status: "within",
    statusLabel: "Within budget",
    message: "You’re comfortably within today’s budget.",
  };
}

function mapTransaction(row: Record<string, unknown>): TransactionRow {
  return {
    id: row.id as string,
    user_id: row.user_id as string,
    account_id: (row.account_id as string | null) ?? null,
    category_id: row.category_id as string,
    merchant: row.merchant as string,
    amount_paise: row.amount_paise as number,
    type: row.type as TransactionType,
    payment_method: row.payment_method as TransactionRow["payment_method"],
    occurred_at: row.occurred_at as string,
    occurred_on: row.occurred_on as string,
    notes: (row.notes as string | null) ?? null,
    source: row.source as TransactionRow["source"],
    external_id: (row.external_id as string | null) ?? null,
    dedupe_key: (row.dedupe_key as string | null) ?? null,
    is_demo: row.is_demo as number,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
    deleted_at: (row.deleted_at as string | null) ?? null,
    category_name: (row.category_name as string | undefined) ?? undefined,
    category_color: (row.category_color as string | undefined) ?? undefined,
    category_icon: (row.category_icon as string | undefined) ?? undefined,
    account_name: (row.account_name as string | null | undefined) ?? null,
  };
}

const TRANSACTION_SELECT = `
  SELECT
    t.*, c.name AS category_name, c.color AS category_color,
    c.icon AS category_icon, a.name AS account_name
  FROM transactions t
  JOIN categories c ON c.id = t.category_id
  LEFT JOIN bank_accounts a ON a.id = t.account_id
`;

export function getCategoryBreakdown(
  userId: string,
  start: string,
  end: string,
): CategoryBreakdown[] {
  const rows = getDb()
    .prepare(
      `SELECT
         c.id AS category_id, c.name, c.color, c.icon,
         SUM(t.amount_paise) AS amount_paise, COUNT(*) AS count
       FROM transactions t
       JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = ? AND t.deleted_at IS NULL
         AND t.type = 'expense'
         AND t.occurred_on BETWEEN ? AND ?
       GROUP BY c.id, c.name, c.color, c.icon
       ORDER BY amount_paise DESC`,
    )
    .all(userId, start, end) as Array<{
    category_id: string;
    name: string;
    color: string;
    icon: string;
    amount_paise: number;
    count: number;
  }>;

  const total = rows.reduce((sum, row) => sum + row.amount_paise, 0);
  return rows.map((row) => ({
    categoryId: row.category_id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    amountPaise: row.amount_paise,
    count: row.count,
    percentage: percentage(row.amount_paise, total),
  }));
}

export function getDailySpending(
  userId: string,
  start: string,
  end: string,
): Array<{ date: string; spentPaise: number; incomePaise: number }> {
  const rows = getDb()
    .prepare(
      `SELECT
         occurred_on AS date,
         SUM(CASE WHEN type = 'expense' THEN amount_paise ELSE 0 END) AS spent,
         SUM(CASE WHEN type = 'income' THEN amount_paise ELSE 0 END) AS income
       FROM transactions
       WHERE user_id = ? AND deleted_at IS NULL
         AND occurred_on BETWEEN ? AND ?
       GROUP BY occurred_on
       ORDER BY occurred_on ASC`,
    )
    .all(userId, start, end) as Array<{ date: string; spent: number; income: number }>;

  return rows.map((row) => ({
    date: row.date,
    spentPaise: row.spent,
    incomePaise: row.income,
  }));
}

export function getRecentTransactions(
  userId: string,
  limit = 6,
): TransactionRow[] {
  const rows = getDb()
    .prepare(
      `${TRANSACTION_SELECT}
       WHERE t.user_id = ? AND t.deleted_at IS NULL
       ORDER BY t.occurred_at DESC
       LIMIT ?`,
    )
    .all(userId, limit) as Array<Record<string, unknown>>;
  return rows.map(mapTransaction);
}

export function getTransactionsForRange(
  userId: string,
  start: string,
  end: string,
): TransactionRow[] {
  const rows = getDb()
    .prepare(
      `${TRANSACTION_SELECT}
       WHERE t.user_id = ? AND t.deleted_at IS NULL
         AND t.occurred_on BETWEEN ? AND ?
       ORDER BY t.occurred_at DESC`,
    )
    .all(userId, start, end) as Array<Record<string, unknown>>;
  return rows.map(mapTransaction);
}

export function getTransactionPage(
  userId: string,
  filters: {
    query?: string;
    categoryId?: string;
    type?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  },
): {
  transactions: TransactionRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
} {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(10, filters.pageSize ?? 20));
  const clauses = ["t.user_id = ?", "t.deleted_at IS NULL"];
  const params: unknown[] = [userId];

  if (filters.query) {
    clauses.push("(t.merchant LIKE ? OR t.notes LIKE ?)");
    params.push(`%${filters.query}%`, `%${filters.query}%`);
  }
  if (filters.categoryId) {
    clauses.push("t.category_id = ?");
    params.push(filters.categoryId);
  }
  if (filters.type) {
    clauses.push("t.type = ?");
    params.push(filters.type);
  }
  if (filters.from) {
    clauses.push("t.occurred_on >= ?");
    params.push(filters.from);
  }
  if (filters.to) {
    clauses.push("t.occurred_on <= ?");
    params.push(filters.to);
  }

  const where = clauses.join(" AND ");
  const db = getDb();
  const total = (
    db
      .prepare(`SELECT COUNT(*) AS count FROM transactions t WHERE ${where}`)
      .get(...params) as { count: number }
  ).count;
  const rows = db
    .prepare(
      `${TRANSACTION_SELECT}
       WHERE ${where}
       ORDER BY t.occurred_at DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, (page - 1) * pageSize) as Array<Record<string, unknown>>;

  return {
    transactions: rows.map(mapTransaction),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export function getDailyReport(
  userId: string,
  profile: ProfileRow,
  date: string,
): DailyReport {
  const db = getDb();
  const budgetMath = getBudgetMath(profile, date);
  const spent = db
    .prepare(
      `SELECT
         COALESCE(SUM(amount_paise), 0) AS spent,
         COUNT(*) AS count
       FROM transactions
       WHERE user_id = ? AND occurred_on = ? AND type = 'expense' AND deleted_at IS NULL`,
    )
    .get(userId, date) as { spent: number; count: number };
  const breakdown = getCategoryBreakdown(userId, date, date);
  const biggest = db
    .prepare(
      `${TRANSACTION_SELECT}
       WHERE t.user_id = ? AND t.occurred_on = ? AND t.type = 'expense' AND t.deleted_at IS NULL
       ORDER BY t.amount_paise DESC LIMIT 1`,
    )
    .get(userId, date) as Record<string, unknown> | undefined;

  const overBudget = Math.max(0, spent.spent - budgetMath.dailyBudgetPaise);
  const remaining = budgetMath.dailyBudgetPaise - spent.spent;
  const observations: string[] = [];

  if (spent.count === 0) {
    observations.push("A no-spend day. Your daily budget stayed completely untouched.");
    observations.push("That’s a quiet win — one that adds up over a month.");
  } else {
    const top = breakdown[0];
    if (top) {
      observations.push(
        `You spent ${formatINR(top.amountPaise)} on ${top.name.toLowerCase()} today.`,
      );
    }
    const food = breakdown.find((item) => item.categoryId === "cat_food");
    if (food && food.percentage >= 15) {
      observations.push(
        `Food delivery accounted for ${Math.round(food.percentage)}% of today’s spending.`,
      );
    }
    if (overBudget > 0) {
      observations.push(
        `You exceeded your daily budget by ${formatINR(overBudget)}.`,
      );
    } else {
      observations.push(
        `You kept ${formatINR(Math.max(0, remaining))} of today’s budget unspent.`,
      );
    }
    if (biggest) {
      const biggestTx = mapTransaction(biggest);
      observations.push(
        `Your biggest expense today was ${biggestTx.merchant} at ${formatINR(biggestTx.amount_paise)}.`,
      );
    }
    const discretionary = breakdown
      .filter((item) =>
        ["cat_shopping", "cat_entertainment", "cat_personal"].includes(
          item.categoryId,
        ),
      )
      .reduce((sum, item) => sum + item.amountPaise, 0);
    if (discretionary > 0 && discretionary / Math.max(1, spent.spent) > 0.35) {
      observations.push(
        `Discretionary spends made up ${Math.round(
          percentage(discretionary, spent.spent),
        )}% of the day. Worth a gentle look.`,
      );
    }
  }

  return {
    date,
    label: new Intl.DateTimeFormat("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date(`${date}T12:00:00+05:30`)),
    budgetPaise: budgetMath.dailyBudgetPaise,
    spentPaise: spent.spent,
    remainingPaise: remaining,
    overBudgetPaise: overBudget,
    transactionCount: spent.count,
    breakdown,
    observations,
    biggestExpense: biggest ? mapTransaction(biggest) : null,
    closingLine: "Tomorrow is a fresh start. Let’s make your money work smarter.",
  };
}

export function getBudgetProgress(
  userId: string,
  month = monthKey(todayIST()),
): BudgetProgress[] {
  const { start, end } = {
    start: getMonthStart(month),
    end: getMonthEnd(month),
  };
  const rows = getDb()
    .prepare(
      `SELECT
         b.*, c.name AS category_name, c.color AS category_color,
         c.icon AS category_icon,
         COALESCE(SUM(CASE WHEN t.type = 'expense' AND t.deleted_at IS NULL
           THEN t.amount_paise ELSE 0 END), 0) AS spent_paise
       FROM budgets b
       JOIN categories c ON c.id = b.category_id
       LEFT JOIN transactions t
         ON t.user_id = b.user_id AND t.category_id = b.category_id
         AND t.occurred_on BETWEEN ? AND ?
       WHERE b.user_id = ? AND b.month = ?
       GROUP BY b.id
       ORDER BY c.sort_order ASC`,
    )
    .all(start, end, userId, month) as Array<
    BudgetRow & { spent_paise: number }
  >;

  return rows.map((row) => {
    const spentPaise = row.spent_paise;
    const utilization = percentage(spentPaise, row.amount_paise);
    let status: BudgetProgress["status"] = "healthy";
    let statusLabel = "On track";
    if (utilization >= 100) {
      status = "over";
      statusLabel = "Over budget";
    } else if (utilization >= row.alert_threshold) {
      status = "near";
      statusLabel = "Almost there";
    } else if (utilization >= row.warn_threshold) {
      status = "watch";
      statusLabel = "Keep an eye";
    }
    const crossedThreshold =
      utilization >= 100 ? 100 : utilization >= 90 ? 90 : utilization >= 70 ? 70 : null;
    return {
      budget: row,
      spentPaise,
      remainingPaise: row.amount_paise - spentPaise,
      utilization,
      status,
      statusLabel,
      crossedThreshold,
    };
  });
}

export function getDashboardData(
  userId: string,
  profile: ProfileRow,
): DashboardData {
  const db = getDb();
  const today = todayIST();
  const month = monthKey(today);
  const start = getMonthStart(month);
  const end = getMonthEnd(month);
  const budgetMath = getBudgetMath(profile, today);

  const todayTotals = db
    .prepare(
      `SELECT
         COALESCE(SUM(amount_paise), 0) AS spent,
         COUNT(*) AS count
       FROM transactions
       WHERE user_id = ? AND occurred_on = ? AND type = 'expense' AND deleted_at IS NULL`,
    )
    .get(userId, today) as { spent: number; count: number };

  const monthTotals = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_paise ELSE 0 END), 0) AS spent,
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount_paise ELSE 0 END), 0) AS income,
         COUNT(*) AS count
       FROM transactions
       WHERE user_id = ? AND occurred_on BETWEEN ? AND ? AND deleted_at IS NULL`,
    )
    .get(userId, start, end) as { spent: number; income: number; count: number };

  const daily = getDailyBudgetStatus(budgetMath.dailyBudgetPaise, todayTotals.spent);
  const monthIncome = profile.monthly_income_paise || monthTotals.income;
  const remainingMonthly = budgetMath.monthlySpendingBudgetPaise - monthTotals.spent;
  const savings = Math.max(0, monthIncome - monthTotals.spent);
  const savingsProgress = profile.savings_target_paise
    ? clampPercent((savings / profile.savings_target_paise) * 100)
    : 0;

  const breakdown = getCategoryBreakdown(userId, start, end);
  const trendDays = Array.from({ length: 7 }, (_, index) => addDaysISO(today, -(6 - index)));
  const trendMap = new Map(
    getDailySpending(userId, trendDays[0], today).map((row) => [row.date, row.spentPaise]),
  );
  const trend = trendDays.map((date) => ({
    date,
    spentPaise: trendMap.get(date) ?? 0,
    budgetPaise: budgetMath.dailyBudgetPaise,
  }));

  const yesterday = addDaysISO(today, -1);
  const budgetProgress = getBudgetProgress(userId, month);
  const budgetAlerts = budgetProgress.filter(
    (item) =>
      item.crossedThreshold !== null &&
      item.crossedThreshold >= item.budget.warn_threshold,
  );

  return {
    budgetMath,
    daily,
    todaySpentPaise: todayTotals.spent,
    monthSpentPaise: monthTotals.spent,
    monthIncomePaise: monthIncome,
    remainingMonthlyPaise: remainingMonthly,
    monthlyUtilization: percentage(monthTotals.spent, budgetMath.monthlySpendingBudgetPaise),
    savingsPaise: savings,
    savingsProgress,
    daysLeft: daysLeftInMonth(today),
    transactionCount: monthTotals.count,
    categoryBreakdown: breakdown,
    recentTransactions: getRecentTransactions(userId, 7),
    trend,
    lastNight: getDailyReport(userId, profile, yesterday),
    budgetAlerts,
    safeToSpendPaise: Math.max(0, Math.min(daily.remainingPaise, remainingMonthly)),
    topCategory: breakdown[0] ?? null,
  };
}

function startOfWeek(date: string): string {
  const parsed = new Date(`${date}T12:00:00+05:30`);
  const day = parsed.getDay();
  const diff = day === 0 ? 6 : day - 1;
  return addDaysISO(date, -diff);
}

export function getAnalyticsData(
  userId: string,
  profile: ProfileRow,
  from: string,
  to: string,
): AnalyticsData {
  const db = getDb();
  const totals = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_paise ELSE 0 END), 0) AS spent,
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount_paise ELSE 0 END), 0) AS income
       FROM transactions
       WHERE user_id = ? AND occurred_on BETWEEN ? AND ? AND deleted_at IS NULL`,
    )
    .get(userId, from, to) as { spent: number; income: number };

  const dailyRows = getDailySpending(userId, from, to);
  const dayCount = Math.max(
    1,
    Math.round(
      (new Date(`${to}T12:00:00`).getTime() -
        new Date(`${from}T12:00:00`).getTime()) /
        86_400_000,
    ) + 1,
  );
  const dailyMap = new Map(dailyRows.map((row) => [row.date, row]));
  const dailyTrend: AnalyticsData["dailyTrend"] = [];
  for (let date = from; date <= to; date = addDaysISO(date, 1)) {
    const row = dailyMap.get(date);
    dailyTrend.push({
      date,
      label: date.slice(8, 10),
      spentPaise: row?.spentPaise ?? 0,
      incomePaise: row?.incomePaise ?? 0,
    });
    if (dailyTrend.length > 370) break;
  }

  const mostExpensive = dailyRows.reduce<{ date: string; spentPaise: number } | null>(
    (best, row) =>
      !best || row.spentPaise > best.spentPaise
        ? { date: row.date, spentPaise: row.spentPaise }
        : best,
    null,
  );

  const weekMap = new Map<string, number>();
  for (const row of dailyRows) {
    const week = startOfWeek(row.date);
    weekMap.set(week, (weekMap.get(week) ?? 0) + row.spentPaise);
  }
  const weeklyTrend = Array.from(weekMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, spentPaise]) => ({
      week,
      label: new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
      }).format(new Date(`${week}T12:00:00+05:30`)),
      spentPaise,
    }));

  const monthRows = db
    .prepare(
      `SELECT
         substr(occurred_on, 1, 7) AS month,
         SUM(CASE WHEN type = 'expense' THEN amount_paise ELSE 0 END) AS spent,
         SUM(CASE WHEN type = 'income' THEN amount_paise ELSE 0 END) AS income
       FROM transactions
       WHERE user_id = ? AND deleted_at IS NULL
         AND occurred_on BETWEEN ? AND ?
       GROUP BY substr(occurred_on, 1, 7)
       ORDER BY month ASC`,
    )
    .all(userId, getMonthStart(lastMonths(6)[0]), to) as Array<{
    month: string;
    spent: number;
    income: number;
  }>;
  const monthlyTrend = lastMonths(6, to.slice(0, 7)).map((month) => {
    const row = monthRows.find((item) => item.month === month);
    return {
      month,
      label: shortMonthLabel(month),
      incomePaise: row?.income || (month === monthKey(todayIST()) ? profile.monthly_income_paise : 0),
      spentPaise: row?.spent ?? 0,
    };
  });

  const merchantRows = db
    .prepare(
      `SELECT merchant, SUM(amount_paise) AS spent, COUNT(*) AS count
       FROM transactions
       WHERE user_id = ? AND occurred_on BETWEEN ? AND ?
         AND type = 'expense' AND deleted_at IS NULL
       GROUP BY merchant
       ORDER BY spent DESC
       LIMIT 8`,
    )
    .all(userId, from, to) as Array<{
    merchant: string;
    spent: number;
    count: number;
  }>;
  const total = totals.spent;
  const merchants = merchantRows.map((row) => ({
    merchant: row.merchant,
    spentPaise: row.spent,
    count: row.count,
    percentage: percentage(row.spent, total),
  }));

  const recurring = db
    .prepare(
      `SELECT amount_paise, frequency FROM subscriptions
       WHERE user_id = ? AND status = 'active'`,
    )
    .all(userId) as Array<{ amount_paise: number; frequency: string }>;
  const recurringMonthly = recurring.reduce((sum, item) => {
    if (item.frequency === "weekly") return sum + Math.round((item.amount_paise * 52) / 12);
    if (item.frequency === "quarterly") return sum + Math.round(item.amount_paise / 3);
    if (item.frequency === "yearly") return sum + Math.round(item.amount_paise / 12);
    return sum + item.amount_paise;
  }, 0);

  return {
    from,
    to,
    totalSpentPaise: totals.spent,
    totalIncomePaise: totals.income,
    averageDailyPaise: Math.round(totals.spent / dayCount),
    savingsRate: savingsRate(totals.income || profile.monthly_income_paise, totals.spent),
    mostExpensiveDay: mostExpensive,
    categoryBreakdown: getCategoryBreakdown(userId, from, to),
    dailyTrend,
    weeklyTrend,
    monthlyTrend,
    merchants,
    recurringMonthlyPaise: recurringMonthly,
    recurringYearlyPaise: recurringMonthly * 12,
  };
}

export function getBankAccounts(userId: string): BankAccountRow[] {
  return getDb()
    .prepare(
      `SELECT * FROM bank_accounts
       WHERE user_id = ?
       ORDER BY is_primary DESC, created_at ASC`,
    )
    .all(userId) as BankAccountRow[];
}

export function getCategories(userId: string): CategoryRow[] {
  return getDb()
    .prepare(
      `SELECT * FROM categories
       WHERE user_id IS NULL OR user_id = ?
       ORDER BY sort_order ASC, name ASC`,
    )
    .all(userId) as CategoryRow[];
}

export function getMonthlyTotals(
  userId: string,
  month: string,
): { spent: number; income: number; count: number } {
  const row = getDb()
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_paise ELSE 0 END), 0) AS spent,
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount_paise ELSE 0 END), 0) AS income,
         COUNT(*) AS count
       FROM transactions
       WHERE user_id = ? AND occurred_on BETWEEN ? AND ? AND deleted_at IS NULL`,
    )
    .get(userId, getMonthStart(month), getMonthEnd(month)) as {
    spent: number;
    income: number;
    count: number;
  };
  return row;
}

export function getMerchantSuggestions(userId: string, limit = 8): string[] {
  const rows = getDb()
    .prepare(
      `SELECT merchant, COUNT(*) AS count
       FROM transactions
       WHERE user_id = ? AND deleted_at IS NULL AND type = 'expense'
       GROUP BY merchant
       ORDER BY count DESC
       LIMIT ?`,
    )
    .all(userId, limit) as Array<{ merchant: string }>;
  return rows.map((row) => row.merchant);
}

export function topMerchantForCategory(
  userId: string,
  categoryId: string,
  start: string,
  end: string,
): { merchant: string; total: number } | null {
  const row = getDb()
    .prepare(
      `SELECT merchant, SUM(amount_paise) AS total
       FROM transactions
       WHERE user_id = ? AND category_id = ? AND type = 'expense'
         AND deleted_at IS NULL AND occurred_on BETWEEN ? AND ?
       GROUP BY merchant
       ORDER BY total DESC LIMIT 1`,
    )
    .get(userId, categoryId, start, end) as { merchant: string; total: number } | undefined;
  return row ?? null;
}

export function searchMerchants(userId: string, query: string): string[] {
  if (!query.trim()) return [];
  const rows = getDb()
    .prepare(
      `SELECT DISTINCT merchant FROM transactions
       WHERE user_id = ? AND deleted_at IS NULL AND merchant LIKE ?
       ORDER BY occurred_on DESC LIMIT 5`,
    )
    .all(userId, `%${normalizeMerchant(query)}%`) as Array<{ merchant: string }>;
  return rows.map((row) => row.merchant);
}

export function monthLabelSafe(month: string): string {
  try {
    return monthLabel(month);
  } catch {
    return month;
  }
}
