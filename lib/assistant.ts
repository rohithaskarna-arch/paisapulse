import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import {
  addDaysISO,
  currentMonthKey,
  daysLeftInMonth,
  getMonthEnd,
  getMonthStart,
  monthLabel,
  previousMonthKey,
  todayIST,
} from "@/lib/date";
import {
  formatINR,
  percentage,
  savingsRate,
} from "@/lib/money";
import {
  getBudgetProgress,
  getBudgetMath,
  getCategoryBreakdown,
  getDailyReport,
  getDailySpending,
  getMonthlyTotals,
} from "@/lib/finance";
import { getSubscriptionSummary, getSubscriptions } from "@/lib/subscriptions";
import type { ProfileRow } from "@/lib/types";

export interface AssistantAnswer {
  answer: string;
  suggestions: string[];
  grounded: boolean;
  source: "paisapulse-engine" | "ai-enhanced";
  facts: Record<string, unknown>;
}

interface ExpenseRow {
  merchant: string;
  amount_paise: number;
  occurred_on: string;
  category_name: string;
}

function findCategory(question: string, userId: string) {
  const db = getDb();
  const categories = db
    .prepare(
      `SELECT id, name, slug FROM categories
       WHERE (user_id IS NULL OR user_id = ?) AND kind = 'expense'
       ORDER BY sort_order`,
    )
    .all(userId) as Array<{ id: string; name: string; slug: string }>;
  const lower = question.toLowerCase();
  const direct = categories.find(
    (category) =>
      lower.includes(category.name.toLowerCase()) ||
      lower.includes(category.slug.replaceAll("-", " ")),
  );
  if (direct) return direct;

  const synonyms: Record<string, string[]> = {
    cat_food: ["food", "eating out", "restaurant", "delivery", "zomato", "swiggy"],
    cat_groceries: ["grocery", "groceries", "blinkit", "zepto", "bigbasket"],
    cat_coffee: ["coffee", "cafe", "chai"],
    cat_shopping: ["shopping", "amazon", "flipkart", "myntra"],
    cat_transport: ["transport", "uber", "ola", "cab", "metro"],
    cat_entertainment: ["entertainment", "movies", "cinema"],
    cat_subscriptions: ["subscription", "netflix", "spotify"],
    cat_health: ["health", "medical", "pharmacy", "gym"],
    cat_travel: ["travel", "flight", "hotel"],
    cat_utilities: ["utility", "utilities", "electricity", "internet", "phone"],
    cat_fuel: ["fuel", "petrol", "diesel"],
  };
  for (const [id, words] of Object.entries(synonyms)) {
    if (words.some((word) => lower.includes(word))) {
      return categories.find((category) => category.id === id) ?? null;
    }
  }
  return null;
}

function biggestExpense(
  userId: string,
  from: string,
  to: string,
): ExpenseRow | null {
  return (
    (getDb()
      .prepare(
        `SELECT t.merchant, t.amount_paise, t.occurred_on, c.name AS category_name
         FROM transactions t JOIN categories c ON c.id = t.category_id
         WHERE t.user_id = ? AND t.type = 'expense' AND t.deleted_at IS NULL
           AND t.occurred_on BETWEEN ? AND ?
         ORDER BY t.amount_paise DESC LIMIT 1`,
      )
      .get(userId, from, to) as ExpenseRow | undefined) ?? null
  );
}

function foodDeliveryTotal(userId: string, from: string, to: string): number {
  const row = getDb()
    .prepare(
      `SELECT COALESCE(SUM(amount_paise), 0) AS total
       FROM transactions
       WHERE user_id = ? AND type = 'expense' AND deleted_at IS NULL
         AND occurred_on BETWEEN ? AND ?
         AND (lower(merchant) LIKE '%zomato%' OR lower(merchant) LIKE '%swiggy%'
              OR lower(merchant) LIKE '%eatsure%' OR lower(merchant) LIKE '%domino%')`,
    )
    .get(userId, from, to) as { total: number };
  return row.total;
}

function fallbackSuggestions(): string[] {
  return [
    "Where did my money go this month?",
    "How much did I spend on food?",
    "What was my biggest expense this week?",
    "How much can I safely spend today?",
    "Compare this month with last month",
  ];
}

function summaryFacts(userId: string, profile: ProfileRow) {
  const today = todayIST();
  const month = currentMonthKey();
  const start = getMonthStart(month);
  const end = getMonthEnd(month);
  const totals = getMonthlyTotals(userId, month);
  const categories = getCategoryBreakdown(userId, start, today);
  const budgetMath = getBudgetMath(profile, today);
  const daily = getDailyReport(userId, profile, today);
  const subscriptions = getSubscriptionSummary(userId);
  return {
    today,
    monthLabel: monthLabel(month),
    incomePaise: profile.monthly_income_paise,
    monthlyBudgetPaise: budgetMath.monthlySpendingBudgetPaise,
    dailyBudgetPaise: budgetMath.dailyBudgetPaise,
    spentThisMonthPaise: totals.spent,
    remainingMonthlyPaise: budgetMath.monthlySpendingBudgetPaise - totals.spent,
    spentTodayPaise: daily.spentPaise,
    remainingTodayPaise: daily.remainingPaise,
    categoryBreakdown: categories.slice(0, 8).map((item) => ({
      category: item.name,
      spentPaise: item.amountPaise,
      share: Math.round(item.percentage),
    })),
    subscriptionMonthlyPaise: subscriptions.monthlyPaise,
    subscriptionYearlyPaise: subscriptions.yearlyPaise,
    end,
  };
}

export async function answerQuestion(
  userId: string,
  profile: ProfileRow,
  question: string,
): Promise<AssistantAnswer> {
  const lower = question.toLowerCase();
  const today = todayIST();
  const month = currentMonthKey();
  const monthStart = getMonthStart(month);
  const monthEnd = getMonthEnd(month);
  const lastMonth = previousMonthKey(month);
  const lastMonthStart = getMonthStart(lastMonth);
  const lastMonthEnd = getMonthEnd(lastMonth);
  const monthTotals = getMonthlyTotals(userId, month);
  const lastMonthTotals = getMonthlyTotals(userId, lastMonth);
  const categories = getCategoryBreakdown(userId, monthStart, today);
  const budgetMath = getBudgetMath(profile, today);
  const todayReport = getDailyReport(userId, profile, today);
  const summary = summaryFacts(userId, profile);
  let answer = "";
  let facts: Record<string, unknown> = summary;
  let suggestions = fallbackSuggestions();

  if (
    lower.includes("where") &&
    (lower.includes("money") || lower.includes("spend") || lower.includes("went"))
  ) {
    if (categories.length === 0) {
      answer = `You haven’t recorded any spending in ${monthLabel(month)} yet. Once you add or import transactions, I’ll show you exactly where it goes.`;
    } else {
      const lines = categories.slice(0, 6).map(
        (item, index) =>
          `${index + 1}. ${item.name} — ${formatINR(item.amountPaise)} (${Math.round(item.percentage)}%)`,
      );
      answer = [
        `So far in ${monthLabel(month)}, you’ve spent ${formatINR(monthTotals.spent)}. Here’s where it went:`,
        "",
        ...lines,
        "",
        categories[0]
          ? `${categories[0].name} is your largest category. That’s ${formatINR(categories[0].amountPaise)}, or ${Math.round(categories[0].percentage)}% of your spending.`
          : "",
      ]
        .filter(Boolean)
        .join("\n");
    }
    suggestions = [
      "What was my biggest expense this month?",
      "How much can I safely spend today?",
      "Compare this month with last month",
    ];
  } else if (
    lower.includes("biggest") ||
    lower.includes("largest") ||
    lower.includes("most expensive")
  ) {
    const range = lower.includes("week")
      ? { from: addDaysISO(today, -6), label: "the last 7 days" }
      : lower.includes("today")
        ? { from: today, label: "today" }
        : { from: monthStart, label: monthLabel(month) };
    const biggest = biggestExpense(userId, range.from, today);
    if (!biggest) {
      answer = `I can’t find any expenses for ${range.label}. Add a transaction or import a statement, and I’ll find your biggest one.`;
    } else {
      answer = `Your biggest expense for ${range.label} was ${formatINR(biggest.amount_paise)} at ${biggest.merchant} on ${new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(`${biggest.occurred_on}T12:00:00+05:30`))}. It sits in ${biggest.category_name}.`;
      facts = { ...summary, biggestExpense: biggest };
    }
    suggestions = [
      "Where did my money go this month?",
      "How much did I spend on food?",
      "How much can I safely spend today?",
    ];
  } else if (
    lower.includes("safe") ||
    lower.includes("can i spend") ||
    lower.includes("left today") ||
    lower.includes("remaining today")
  ) {
    const monthlyRemaining = Math.max(
      0,
      budgetMath.monthlySpendingBudgetPaise - monthTotals.spent,
    );
    const safe = Math.max(
      0,
      Math.min(todayReport.remainingPaise, monthlyRemaining),
    );
    const dailyRemaining = todayReport.remainingPaise;
    answer = [
      `Your daily budget is ${formatINR(budgetMath.dailyBudgetPaise)} and you’ve spent ${formatINR(todayReport.spentPaise)} today.`,
      dailyRemaining >= 0
        ? `That leaves ${formatINR(dailyRemaining)} of today’s budget.`
        : `You’re ${formatINR(Math.abs(dailyRemaining))} over today’s budget.`,
      `With ${formatINR(monthlyRemaining)} left for the rest of the month, a comfortable number to spend today is ${formatINR(safe)}.`,
      safe === 0
        ? "That’s not a punishment — it just means today is a good day to pause on non-essential spends."
        : "This is a guide, not a rule. You decide what feels right.",
    ].join("\n");
    facts = {
      ...summary,
      safeToSpendPaise: safe,
      monthlyRemainingPaise: monthlyRemaining,
    };
    suggestions = [
      "Where did my money go this month?",
      "How much can I save by reducing food delivery?",
      "Show my category budgets",
    ];
  } else if (
    lower.includes("save") &&
    (lower.includes("food") || lower.includes("delivery") || lower.includes("cut") || lower.includes("reduce"))
  ) {
    const delivery = foodDeliveryTotal(userId, monthStart, today);
    const reduced = Math.round(delivery * 0.25);
    const foodCategory = categories.find((item) => item.categoryId === "cat_food");
    if (delivery === 0 && !foodCategory) {
      answer = `I don’t see any food delivery spending in ${monthLabel(month)} yet. If that changes, I can estimate the savings from cutting back.`;
    } else {
      answer = [
        `You’ve spent ${formatINR(delivery)} on food delivery platforms so far this month.`,
        `Cutting that by 25% would keep about ${formatINR(reduced)} in your pocket this month — roughly ${formatINR(reduced * 12)} across a year if the pattern holds.`,
        foodCategory
          ? `Overall food & dining is ${formatINR(foodCategory.amountPaise)} this month (${Math.round(foodCategory.percentage)}% of spending).`
          : "",
        "A realistic start: swap two delivery orders a week for a home-cooked meal or a nearby café.",
      ]
        .filter(Boolean)
        .join("\n");
      facts = {
        ...summary,
        foodDeliveryPaise: delivery,
        potentialMonthlySavingPaise: reduced,
        potentialYearlySavingPaise: reduced * 12,
      };
    }
    suggestions = [
      "How much did I spend on food?",
      "Show my category budgets",
      "Where did my money go this month?",
    ];
  } else if (
    lower.includes("compare") ||
    lower.includes("last month") ||
    lower.includes("previous month")
  ) {
    const difference = monthTotals.spent - lastMonthTotals.spent;
    const direction = difference > 0 ? "more" : "less";
    const change =
      lastMonthTotals.spent > 0
        ? Math.abs(Math.round((difference / lastMonthTotals.spent) * 100))
        : 0;
    const lastCategories = getCategoryBreakdown(userId, lastMonthStart, lastMonthEnd);
    const biggestChange = categories
      .map((item) => {
        const previous =
          lastCategories.find((previousItem) => previousItem.categoryId === item.categoryId)
            ?.amountPaise ?? 0;
        return { name: item.name, change: item.amountPaise - previous };
      })
      .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0];
    answer = [
      `${monthLabel(month)}: ${formatINR(monthTotals.spent)} spent so far.`,
      `${monthLabel(lastMonth)}: ${formatINR(lastMonthTotals.spent)} spent in the full month.`,
      lastMonthTotals.spent > 0
        ? `That’s ${formatINR(Math.abs(difference))} ${direction} (${change}%) than last month.`
        : "There isn’t enough data from last month for a percentage comparison yet.",
      biggestChange
        ? `The biggest category shift is ${biggestChange.name}, ${biggestChange.change >= 0 ? "up" : "down"} ${formatINR(Math.abs(biggestChange.change))}.`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
    facts = {
      ...summary,
      currentMonthSpentPaise: monthTotals.spent,
      lastMonthSpentPaise: lastMonthTotals.spent,
      differencePaise: difference,
    };
    suggestions = [
      "Where did my money go this month?",
      "What subscriptions am I paying for?",
      "How much can I safely spend today?",
    ];
  } else if (lower.includes("subscription") || lower.includes("recurring")) {
    const subscriptions = getSubscriptions(userId).filter(
      (item) => item.status !== "cancelled",
    );
    if (subscriptions.length === 0) {
      answer =
        "I haven’t found any recurring subscriptions yet. I only call something a subscription after seeing at least two matching charges — never from a single transaction.";
    } else {
      const active = subscriptions.filter((item) => item.status === "active");
      const forgotten = subscriptions.filter((item) => item.status === "forgotten");
      answer = [
        `You have ${active.length} active recurring payment${active.length === 1 ? "" : "s"}, totalling about ${formatINR(getSubscriptionSummary(userId).monthlyPaise)} a month.`,
        "",
        ...active.slice(0, 6).map(
          (item) => `• ${item.merchant}: ${formatINR(item.amount_paise)} / ${item.frequency}`,
        ),
        forgotten.length > 0
          ? `\nWorth a look: ${forgotten.map((item) => item.merchant).join(", ")} may be forgotten — ${formatINR(getSubscriptionSummary(userId).forgottenYearlyPaise)} a year if they’re still running.`
          : "",
      ]
        .filter(Boolean)
        .join("\n");
      facts = { ...summary, subscriptions };
    }
    suggestions = [
      "How much can I safely spend today?",
      "Where did my money go this month?",
      "Show my category budgets",
    ];
  } else if (lower.includes("budget")) {
    const budgets = getBudgetProgress(userId);
    if (budgets.length === 0) {
      answer =
        "You haven’t set category budgets yet. The overall monthly budget is based on your income minus savings target. Add a category budget to get gentle 70%, 90% and 100% alerts.";
    } else {
      answer = [
        `Your overall spending budget is ${formatINR(budgetMath.monthlySpendingBudgetPaise)} this month.`,
        `So far you’ve used ${formatINR(monthTotals.spent)}, leaving ${formatINR(Math.max(0, budgetMath.monthlySpendingBudgetPaise - monthTotals.spent))}.`,
        "",
        ...budgets.slice(0, 6).map(
          (item) =>
            `• ${item.budget.category_name}: ${Math.round(item.utilization)}% used (${formatINR(item.spentPaise)} of ${formatINR(item.budget.amount_paise)})`,
        ),
      ].join("\n");
      facts = { ...summary, budgets };
    }
    suggestions = [
      "Where did my money go this month?",
      "How much can I save by reducing food delivery?",
      "What was my biggest expense this week?",
    ];
  } else {
    const category = findCategory(question, userId);
    if (category) {
      const breakdown = categories.find((item) => item.categoryId === category.id);
      const spent = breakdown?.amountPaise ?? 0;
      const rows = getDb()
        .prepare(
          `SELECT merchant, SUM(amount_paise) AS total, COUNT(*) AS count
           FROM transactions
           WHERE user_id = ? AND category_id = ? AND type = 'expense'
             AND deleted_at IS NULL AND occurred_on BETWEEN ? AND ?
           GROUP BY merchant ORDER BY total DESC LIMIT 3`,
        )
        .all(userId, category.id, monthStart, today) as Array<{
        merchant: string;
        total: number;
        count: number;
      }>;
      answer = [
        `You’ve spent ${formatINR(spent)} on ${category.name.toLowerCase()} in ${monthLabel(month)}.`,
        breakdown
          ? `That’s ${Math.round(breakdown.percentage)}% of your spending across ${breakdown.count} transaction${breakdown.count === 1 ? "" : "s"}.`
          : "",
        rows.length > 0
          ? `Top merchants: ${rows.map((row) => `${row.merchant} (${formatINR(row.total)})`).join(", ")}.`
          : "",
        spent > 0
          ? `Your average per transaction is ${formatINR(Math.round(spent / Math.max(1, breakdown?.count ?? 1)))}.`
          : "",
      ]
        .filter(Boolean)
        .join("\n");
      facts = { ...summary, category, spentPaise: spent, merchants: rows };
      suggestions = [
        "How much can I safely spend today?",
        "Where did my money go this month?",
        "How much can I save by reducing food delivery?",
      ];
    } else if (
      lower.includes("income") ||
      lower.includes("salary") ||
      lower.includes("earn")
    ) {
      answer = `Your monthly income is set to ${formatINR(profile.monthly_income_paise)} with a savings target of ${formatINR(profile.savings_target_paise)}. That gives you a monthly spending budget of ${formatINR(budgetMath.monthlySpendingBudgetPaise)}, or about ${formatINR(budgetMath.dailyBudgetPaise)} a day using a ${budgetMath.methodLabel}.`;
    } else {
      const savings = Math.max(0, profile.monthly_income_paise - monthTotals.spent);
      const top = categories[0];
      answer = [
        `Here’s a quick, factual snapshot for ${monthLabel(month)}:`,
        `• Spent: ${formatINR(monthTotals.spent)}`,
        `• Monthly budget: ${formatINR(budgetMath.monthlySpendingBudgetPaise)}`,
        `• Left this month: ${formatINR(Math.max(0, budgetMath.monthlySpendingBudgetPaise - monthTotals.spent))}`,
        `• Spent today: ${formatINR(todayReport.spentPaise)} of ${formatINR(budgetMath.dailyBudgetPaise)}`,
        top ? `• Biggest category: ${top.name} (${formatINR(top.amountPaise)})` : "",
        `• Savings rate so far: ${Math.round(savingsRate(profile.monthly_income_paise, monthTotals.spent))}%`,
        "",
        `Ask me about a category, your biggest expense, subscriptions, budgets, or how much is safe to spend today.`,
      ]
        .filter(Boolean)
        .join("\n");
      facts = { ...summary, savingsPaise: savings };
    }
  }

  const enhanced = await enhanceWithModel(question, answer, facts);
  return {
    answer: enhanced.answer,
    suggestions,
    grounded: true,
    source: enhanced.source,
    facts,
  };
}

async function enhanceWithModel(
  question: string,
  deterministicAnswer: string,
  facts: Record<string, unknown>,
): Promise<{ answer: string; source: AssistantAnswer["source"] }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { answer: deterministicAnswer, source: "paisapulse-engine" };
  }
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
        temperature: 0.2,
        max_tokens: 420,
        messages: [
          {
            role: "system",
            content:
              "You are PaisaPulse, a warm personal finance assistant for Indian users. Rewrite the supplied grounded answer in natural Indian English, using only the supplied facts. Never invent a transaction, amount, merchant, date, or category. Never shame the user. Keep it under 130 words. Preserve every rupee figure exactly. Do not add financial advice beyond the facts.",
          },
          {
            role: "user",
            content: `Question: ${question}\n\nGrounded answer:\n${deterministicAnswer}\n\nFacts JSON:\n${JSON.stringify(facts)}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) {
      return { answer: deterministicAnswer, source: "paisapulse-engine" };
    }
    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = payload.choices?.[0]?.message?.content?.trim();
    if (!text) return { answer: deterministicAnswer, source: "paisapulse-engine" };
    return { answer: text, source: "ai-enhanced" };
  } catch {
    return { answer: deterministicAnswer, source: "paisapulse-engine" };
  }
}

export function getAssistantHistory(userId: string, limit = 30) {
  return getDb()
    .prepare(
      `SELECT role, content, created_at FROM assistant_messages
       WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
    )
    .all(userId, limit)
    .reverse() as Array<{ role: "user" | "assistant"; content: string; created_at: string }>;
}

export function saveAssistantMessage(
  userId: string,
  role: "user" | "assistant",
  content: string,
): void {
  getDb()
    .prepare(
      "INSERT INTO assistant_messages (id, user_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .run(randomUUID(), userId, role, content, new Date().toISOString());
}

export function assistantCategoryShare(
  userId: string,
  categoryId: string,
  from: string,
  to: string,
): number {
  const breakdown = getCategoryBreakdown(userId, from, to);
  const total = breakdown.reduce((sum, item) => sum + item.amountPaise, 0);
  return percentage(
    breakdown.find((item) => item.categoryId === categoryId)?.amountPaise ?? 0,
    total,
  );
}

export function assistantSpendingDays(
  userId: string,
  from: string,
  to: string,
): number {
  return getDailySpending(userId, from, to).length;
}

export function assistantDaysLeft(): number {
  return daysLeftInMonth();
}

export function assistantMonthLabel(): string {
  return monthLabel(currentMonthKey());
}
