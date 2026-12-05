import type Database from "better-sqlite3";
import { hashPassword } from "@/lib/password";
import {
  addDaysISO,
  addMonthsISO,
  formatDateIST,
  lastMonths,
  localDateTimeToIso,
  monthBounds,
  monthKey,
  todayIST,
} from "@/lib/date";
import { formatINR } from "@/lib/money";
import { normalizeMerchant } from "@/lib/utils";

type Db = Database.Database;

const DEMO_USER_ID = "usr_demo";
const DEMO_EMAIL = "demo@paisapulse.in";
const DEMO_PASSWORD = "Demo@1234";
const MONTHLY_INCOME = 10_000_000; // ₹1,00,000 in paise
const SAVINGS_TARGET = 2_000_000; // ₹20,000
const SPENDING_BUDGET = 8_000_000; // ₹80,000
const DAILY_BUDGET = Math.round(SPENDING_BUDGET / 30); // ₹2,666.67

function mulberry32(seed: number) {
  return function random() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SPEND_POOL = [
  {
    category: "cat_coffee",
    merchants: ["Third Wave Coffee", "Blue Tokai", "Starbucks", "Chai Point"],
    min: 120,
    max: 420,
    method: "upi",
  },
  {
    category: "cat_food",
    merchants: ["Zomato", "Swiggy", "Domino's", "Truffles", "Meghana Foods", "Dyu Art Cafe"],
    min: 180,
    max: 950,
    method: "upi",
  },
  {
    category: "cat_groceries",
    merchants: ["Blinkit", "Zepto", "BigBasket", "DMart", "Instamart"],
    min: 250,
    max: 1_800,
    method: "upi",
  },
  {
    category: "cat_shopping",
    merchants: ["Amazon", "Flipkart", "Myntra", "Nykaa", "Decathlon"],
    min: 350,
    max: 3_200,
    method: "credit_card",
  },
  {
    category: "cat_transport",
    merchants: ["Uber", "Ola", "Rapido", "Namma Metro"],
    min: 60,
    max: 520,
    method: "upi",
  },
  {
    category: "cat_entertainment",
    merchants: ["PVR Cinemas", "BookMyShow", "Board Game Cafe"],
    min: 250,
    max: 1_400,
    method: "upi",
  },
  {
    category: "cat_health",
    merchants: ["Apollo Pharmacy", "Practo", "PharmEasy"],
    min: 180,
    max: 1_600,
    method: "upi",
  },
  {
    category: "cat_personal",
    merchants: ["Urban Company", "Looks Salon", "The Body Shop"],
    min: 300,
    max: 1_900,
    method: "credit_card",
  },
  {
    category: "cat_travel",
    merchants: ["MakeMyTrip", "IRCTC", "IndiGo"],
    min: 800,
    max: 6_500,
    method: "credit_card",
  },
  {
    category: "cat_fuel",
    merchants: ["Shell", "Indian Oil", "HP Petrol Pump"],
    min: 500,
    max: 2_500,
    method: "credit_card",
  },
  {
    category: "cat_misc",
    merchants: ["Local Vendor", "Stationery Mart", "Temple Donation"],
    min: 80,
    max: 700,
    method: "cash",
  },
];

const SUBSCRIPTIONS = [
  {
    merchant: "Netflix",
    amount: 64_900,
    offset: 3,
    frequency: "monthly",
    status: "active",
    category: "cat_subscriptions",
    confidence: 96,
  },
  {
    merchant: "Spotify",
    amount: 11_900,
    offset: 8,
    frequency: "monthly",
    status: "active",
    category: "cat_subscriptions",
    confidence: 94,
  },
  {
    merchant: "YouTube Premium",
    amount: 14_900,
    offset: 12,
    frequency: "monthly",
    status: "active",
    category: "cat_subscriptions",
    confidence: 91,
  },
  {
    merchant: "Cult.fit",
    amount: 1_49_900,
    offset: 15,
    frequency: "monthly",
    status: "active",
    category: "cat_health",
    confidence: 89,
  },
  {
    merchant: "iCloud+",
    amount: 7_500,
    offset: 20,
    frequency: "monthly",
    status: "active",
    category: "cat_subscriptions",
    confidence: 93,
  },
  {
    merchant: "Adobe Creative Cloud",
    amount: 1_67_500,
    offset: 70,
    frequency: "monthly",
    status: "forgotten",
    category: "cat_subscriptions",
    confidence: 82,
  },
];

interface InsertTransaction {
  id: string;
  userId: string;
  accountId: string | null;
  categoryId: string;
  merchant: string;
  amountPaise: number;
  type: "expense" | "income" | "transfer" | "refund" | "investment";
  paymentMethod: string;
  date: string;
  time?: string;
  notes?: string;
  source: "demo";
  isDemo: 1;
}

export function seedDemoData(
  db: Db,
  options: { force?: boolean } = {},
): { seeded: boolean } {
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ? LIMIT 1")
    .get(DEMO_EMAIL) as { id: string } | undefined;
  if (existing && !options.force) return { seeded: false };
  // Audit rows survive user deletion via ON DELETE SET NULL, so always clear the
  // deterministic seed row before reseeding.
  db.prepare("DELETE FROM audit_logs WHERE id = 'audit_demo_seed'").run();
  if (existing) {
    db.prepare(
      "DELETE FROM audit_logs WHERE user_id = ?",
    ).run(existing.id);
    db.prepare("DELETE FROM users WHERE id = ?").run(existing.id);
  }

  const now = new Date().toISOString();
  const today = todayIST();
  const random = mulberry32(20261205);
  let sequence = 0;

  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, name, is_demo, created_at, updated_at, last_login_at)
    VALUES (?, ?, ?, ?, 1, ?, ?, NULL)
  `);
  const insertProfile = db.prepare(`
    INSERT INTO profiles (
      user_id, monthly_income_paise, savings_target_paise, salary_credit_day,
      budget_method, onboarding_complete, timezone, currency, consented_at, updated_at
    ) VALUES (?, ?, ?, 1, 'calendar_30', 1, 'Asia/Kolkata', 'INR', ?, ?)
  `);
  const insertPreferences = db.prepare(`
    INSERT INTO user_preferences (
      user_id, morning_budget_enabled, morning_time, nightly_report_enabled,
      nightly_time, weekly_report_enabled, monthly_report_enabled,
      budget_alerts_enabled, email_enabled, push_enabled,
      quiet_hours_start, quiet_hours_end, updated_at
    ) VALUES (?, 1, '08:00', 1, '21:00', 1, 1, 1, 0, 1, '22:30', '07:30', ?)
  `);
  const insertConsent = db.prepare(`
    INSERT INTO user_consents (user_id, consent_type, granted, version, updated_at)
    VALUES (?, ?, ?, '1.0', ?)
  `);
  const insertAccount = db.prepare(`
    INSERT INTO bank_accounts (
      id, user_id, name, institution, account_type, last4, balance_paise,
      source, is_primary, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'demo', ?, 1, ?, ?)
  `);
  const insertBudget = db.prepare(`
    INSERT INTO budgets (
      id, user_id, category_id, amount_paise, month, warn_threshold,
      alert_threshold, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 70, 90, ?, ?)
  `);
  const insertTransaction = db.prepare(`
    INSERT INTO transactions (
      id, user_id, account_id, category_id, merchant, amount_paise, type,
      payment_method, occurred_at, occurred_on, notes, source, external_id,
      dedupe_key, is_demo, created_at, updated_at
    ) VALUES (
      @id, @userId, @accountId, @categoryId, @merchant, @amountPaise, @type,
      @paymentMethod, @occurredAt, @occurredOn, @notes, @source, @externalId,
      @dedupeKey, @isDemo, @createdAt, @updatedAt
    )
  `);
  const insertSubscription = db.prepare(`
    INSERT INTO subscriptions (
      id, user_id, merchant, normalized_merchant, amount_paise, frequency,
      next_expected_date, last_seen_date, first_seen_date, confidence, status,
      category_id, transaction_count, source, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'demo', 1, ?, ?)
  `);
  const insertNotification = db.prepare(`
    INSERT INTO notifications (
      id, user_id, type, title, body, channel, status, scheduled_for,
      sent_at, read_at, metadata, dedupe_key, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertRule = db.prepare(`
    INSERT INTO category_rules (
      id, user_id, pattern, category_id, priority, source, hits, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 100, 'learned', ?, ?, ?)
  `);
  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (
      id, user_id, action, entity_type, entity_id, metadata, ip, user_agent, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, ?)
  `);

  const runSeed = db.transaction(() => {
    insertUser.run(
      DEMO_USER_ID,
      DEMO_EMAIL,
      hashPassword(DEMO_PASSWORD),
      "Aarav Sharma",
      now,
      now,
    );
    insertProfile.run(
      DEMO_USER_ID,
      MONTHLY_INCOME,
      SAVINGS_TARGET,
      now,
      now,
    );
    insertPreferences.run(DEMO_USER_ID, now);
    insertConsent.run(DEMO_USER_ID, "data_processing", 1, now);
    insertConsent.run(DEMO_USER_ID, "notifications", 1, now);
    insertConsent.run(DEMO_USER_ID, "account_aggregator", 0, now);

    const hdfcAccount = "acc_demo_hdfc";
    const iciciCard = "acc_demo_icici";
    insertAccount.run(
      hdfcAccount,
      DEMO_USER_ID,
      "Everyday savings",
      "HDFC Bank",
      "savings",
      "4821",
      4_82_300,
      1,
      now,
      now,
    );
    insertAccount.run(
      iciciCard,
      DEMO_USER_ID,
      "Amazon Pay credit card",
      "ICICI Bank",
      "credit_card",
      "9920",
      0,
      0,
      now,
      now,
    );

    const budgets: Array<[string, string, number]> = [
      ["cat_food", "Food & dining", 8_00_000],
      ["cat_groceries", "Groceries", 6_00_000],
      ["cat_coffee", "Coffee & beverages", 1_00_000],
      ["cat_shopping", "Shopping", 5_00_000],
      ["cat_transport", "Transportation", 3_00_000],
      ["cat_entertainment", "Entertainment", 3_00_000],
      ["cat_subscriptions", "Subscriptions", 1_50_000],
      ["cat_health", "Healthcare", 2_00_000],
    ];
    const currentMonth = monthKey(today);
    for (const [categoryId, label, amount] of budgets) {
      insertBudget.run(
        `bud_demo_${categoryId}_${currentMonth}`,
        DEMO_USER_ID,
        categoryId,
        amount,
        currentMonth,
        now,
        now,
      );
      insertRule.run(
        `rule_demo_${categoryId}`,
        DEMO_USER_ID,
        label.toLowerCase(),
        categoryId,
        12,
        now,
        now,
      );
    }

    const addTransaction = (input: InsertTransaction) => {
      sequence += 1;
      insertTransaction.run({
        id: input.id || `txn_demo_${String(sequence).padStart(4, "0")}`,
        userId: DEMO_USER_ID,
        accountId: input.accountId,
        categoryId: input.categoryId,
        merchant: input.merchant,
        amountPaise: input.amountPaise,
        type: input.type,
        paymentMethod: input.paymentMethod,
        occurredAt: localDateTimeToIso(input.date, input.time ?? "12:30"),
        occurredOn: input.date,
        notes: input.notes ?? null,
        source: "demo",
        externalId: `demo-${sequence}`,
        dedupeKey: `demo-${sequence}`,
        isDemo: 1,
        createdAt: now,
        updatedAt: now,
      });
    };

    // The exact sample set from the product brief. These are today's expenses.
    const todaySamples: Array<[string, string, number, string, string, string]> = [
      ["Blue Tokai Coffee", "cat_coffee", 25_000, "upi", "08:20", hdfcAccount],
      ["Blinkit", "cat_groceries", 60_000, "upi", "11:05", hdfcAccount],
      ["Zomato", "cat_food", 40_000, "upi", "13:15", hdfcAccount],
      ["Swiggy", "cat_food", 50_000, "credit_card", "16:40", iciciCard],
      ["Amazon", "cat_shopping", 75_000, "credit_card", "18:10", iciciCard],
      ["Uber", "cat_transport", 30_000, "upi", "20:05", hdfcAccount],
    ];
    for (const [merchant, category, amount, method, time, account] of todaySamples) {
      addTransaction({
        id: `txn_demo_today_${normalizeMerchant(merchant).replaceAll(" ", "_")}`,
        userId: DEMO_USER_ID,
        accountId: account,
        categoryId: category,
        merchant,
        amountPaise: amount,
        type: "expense",
        paymentMethod: method,
        date: today,
        time,
        notes: "Demo transaction",
        source: "demo",
        isDemo: 1,
      });
    }

    // Recurring subscriptions, with three observed charges for reliable detection.
    for (const subscription of SUBSCRIPTIONS) {
      const lastSeen = addDaysISO(today, -subscription.offset);
      for (let cycle = 0; cycle < 3; cycle += 1) {
        const date = addDaysISO(lastSeen, -(cycle * 30));
        addTransaction({
          id: `txn_demo_sub_${normalizeMerchant(subscription.merchant).replaceAll(" ", "_")}_${cycle}`,
          userId: DEMO_USER_ID,
          accountId: subscription.category === "cat_health" ? hdfcAccount : iciciCard,
          categoryId: subscription.category,
          merchant: subscription.merchant,
          amountPaise: subscription.amount,
          type: "expense",
          paymentMethod: "auto_debit",
          date,
          time: "07:30",
          notes: "Recurring subscription",
          source: "demo",
          isDemo: 1,
        });
      }
      insertSubscription.run(
        `sub_demo_${normalizeMerchant(subscription.merchant).replaceAll(" ", "_")}`,
        DEMO_USER_ID,
        subscription.merchant,
        normalizeMerchant(subscription.merchant),
        subscription.amount,
        subscription.frequency,
        addDaysISO(lastSeen, 30),
        lastSeen,
        addDaysISO(lastSeen, -60),
        subscription.confidence,
        subscription.status,
        subscription.category,
        3,
        now,
        now,
      );
    }

    // Fixed monthly bills across the last six months.
    const months = lastMonths(6);
    for (const month of months) {
      const { start, end } = monthBounds(month);
      const isFuture = start > today;
      if (isFuture) continue;

      const salaryDate = start;
      if (salaryDate <= today) {
        addTransaction({
          id: `txn_demo_salary_${month}`,
          userId: DEMO_USER_ID,
          accountId: hdfcAccount,
          categoryId: "cat_income",
          merchant: "Acme Technologies — Salary",
          amountPaise: MONTHLY_INCOME,
          type: "income",
          paymentMethod: "net_banking",
          date: salaryDate,
          time: "09:00",
          notes: "Monthly salary credit",
          source: "demo",
          isDemo: 1,
        });
      }

      const fixed: Array<{
        day: number;
        category: string;
        merchant: string;
        amount: number;
        type: "expense" | "investment" | "transfer";
        method: string;
        account: string;
      }> = [
        {
          day: 2,
          category: "cat_rent",
          merchant: "Landlord — Indiranagar",
          amount: 1_80_000,
          type: "expense",
          method: "net_banking",
          account: hdfcAccount,
        },
        {
          day: 3,
          category: "cat_investments",
          merchant: "Groww — Nifty 50 Index SIP",
          amount: 5_00_000,
          type: "investment",
          method: "net_banking",
          account: hdfcAccount,
        },
        {
          day: 4,
          category: "cat_utilities",
          merchant: "BESCOM Electricity",
          amount: 1_24_000,
          type: "expense",
          method: "upi",
          account: hdfcAccount,
        },
        {
          day: 5,
          category: "cat_utilities",
          merchant: "Airtel Fiber",
          amount: 1_19_900,
          type: "expense",
          method: "auto_debit",
          account: hdfcAccount,
        },
        {
          day: 10,
          category: "cat_bills",
          merchant: "ICICI Credit Card Bill",
          amount: 2_40_000,
          type: "transfer",
          method: "net_banking",
          account: hdfcAccount,
        },
      ];
      for (const item of fixed) {
        const date = `${month}-${String(item.day).padStart(2, "0")}`;
        if (date > today || date > end) continue;
        addTransaction({
          id: `txn_demo_fixed_${month}_${item.day}`,
          userId: DEMO_USER_ID,
          accountId: item.account,
          categoryId: item.category,
          merchant: item.merchant,
          amountPaise: item.amount,
          type: item.type,
          paymentMethod: item.method,
          date,
          time: "10:00",
          notes: "Recurring monthly payment",
          source: "demo",
          isDemo: 1,
        });
      }
    }

    // Organic spending history for trends and analytics.
    for (let offset = 1; offset <= 170; offset += 1) {
      const date = addDaysISO(today, -offset);
      const count = random() < 0.2 ? 0 : random() < 0.7 ? 1 : 2;
      for (let index = 0; index < count; index += 1) {
        const pool = SPEND_POOL[Math.floor(random() * SPEND_POOL.length)];
        const merchant = pool.merchants[Math.floor(random() * pool.merchants.length)];
        const rupees =
          pool.min + Math.floor(random() * Math.max(1, pool.max - pool.min));
        const hour = 8 + Math.floor(random() * 13);
        const minute = Math.floor(random() * 60);
        addTransaction({
          id: `txn_demo_spend_${offset}_${index}`,
          userId: DEMO_USER_ID,
          accountId: pool.method === "credit_card" ? iciciCard : hdfcAccount,
          categoryId: pool.category,
          merchant,
          amountPaise: rupees * 100,
          type: "expense",
          paymentMethod: pool.method,
          date,
          time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
          source: "demo",
          isDemo: 1,
        });
      }
    }

    // Generate daily and monthly summaries from the seeded ledger.
    const insertDaily = db.prepare(`
      INSERT OR REPLACE INTO daily_summaries (
        user_id, date, budget_paise, spent_paise, income_paise,
        transaction_count, generated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (let offset = 0; offset < 45; offset += 1) {
      const date = addDaysISO(today, -offset);
      const row = db
        .prepare(
          `SELECT
             COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_paise ELSE 0 END), 0) AS spent,
             COALESCE(SUM(CASE WHEN type = 'income' THEN amount_paise ELSE 0 END), 0) AS income,
             COUNT(*) AS count
           FROM transactions
           WHERE user_id = ? AND occurred_on = ? AND deleted_at IS NULL`,
        )
        .get(DEMO_USER_ID, date) as {
        spent: number;
        income: number;
        count: number;
      };
      insertDaily.run(
        DEMO_USER_ID,
        date,
        DAILY_BUDGET,
        row.spent,
        row.income,
        row.count,
        now,
      );
    }

    const insertMonthly = db.prepare(`
      INSERT OR REPLACE INTO monthly_summaries (
        user_id, month, income_paise, spent_paise, savings_paise, generated_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const month of months) {
      const { start, end } = monthBounds(month);
      const row = db
        .prepare(
          `SELECT
             COALESCE(SUM(CASE WHEN type = 'income' THEN amount_paise ELSE 0 END), 0) AS income,
             COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_paise ELSE 0 END), 0) AS spent
           FROM transactions
           WHERE user_id = ? AND occurred_on BETWEEN ? AND ? AND deleted_at IS NULL`,
        )
        .get(DEMO_USER_ID, start, end) as { income: number; spent: number };
      insertMonthly.run(
        DEMO_USER_ID,
        month,
        row.income,
        row.spent,
        Math.max(0, row.income - row.spent),
        now,
      );
    }

    // A realistic notification centre.
    const yesterday = addDaysISO(today, -1);
    const yesterdaySpend = db
      .prepare(
        `SELECT COALESCE(SUM(amount_paise), 0) AS total
         FROM transactions
         WHERE user_id = ? AND occurred_on = ? AND type = 'expense' AND deleted_at IS NULL`,
      )
      .get(DEMO_USER_ID, yesterday) as { total: number };

    insertNotification.run(
      "notif_demo_welcome",
      DEMO_USER_ID,
      "welcome",
      "Welcome to PaisaPulse",
      "Your money has a story. We’re here to help you read it — one day at a time.",
      "in_app",
      "sent",
      now,
      now,
      null,
      JSON.stringify({ demo: true }),
      "demo-welcome",
      now,
    );
    insertNotification.run(
      "notif_demo_nightly",
      DEMO_USER_ID,
      "nightly_report",
      "Your daily financial recap",
      `Yesterday you spent ${formatINR(yesterdaySpend.total)} against a daily budget of ${formatINR(DAILY_BUDGET)}. Open the full recap to see where it went.`,
      "in_app",
      "sent",
      now,
      now,
      null,
      JSON.stringify({ date: yesterday }),
      `demo-nightly-${yesterday}`,
      now,
    );
    insertNotification.run(
      "notif_demo_budget",
      DEMO_USER_ID,
      "budget_alert",
      "Food & dining budget is 70% used",
      "You’re getting close to your food budget. No judgement — just a gentle heads-up.",
      "in_app",
      "sent",
      now,
      now,
      null,
      JSON.stringify({ category: "Food & dining", threshold: 70 }),
      `demo-budget-food-${currentMonth}`,
      now,
    );
    insertNotification.run(
      "notif_demo_weekly",
      DEMO_USER_ID,
      "weekly_report",
      "Your week in money",
      "A quick look at your spending patterns this week, plus one small idea for next week.",
      "in_app",
      "sent",
      now,
      null,
      null,
      JSON.stringify({ week: "last" }),
      `demo-weekly-${today}`,
      now,
    );

    insertAudit.run(
      "audit_demo_seed",
      DEMO_USER_ID,
      "demo.seeded",
      "user",
      DEMO_USER_ID,
      JSON.stringify({ transactions: sequence }),
      now,
    );
  });

  runSeed();
  return { seeded: true };
}

export const DEMO_ACCOUNT = {
  email: DEMO_EMAIL,
  password: DEMO_PASSWORD,
  userId: DEMO_USER_ID,
};
