import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import { nowIso } from "@/lib/date";
import { normalizeMerchant } from "@/lib/utils";
import type { TransactionType } from "@/lib/types";

interface KeywordRule {
  categoryId: string;
  keywords: string[];
}

// Ordered from most specific to least specific. Coffee is checked before the
// broader food bucket, and subscriptions before entertainment.
const KEYWORD_RULES: KeywordRule[] = [
  {
    categoryId: "cat_coffee",
    keywords: [
      "coffee",
      "starbucks",
      "blue tokai",
      "third wave",
      "chai",
      "cafe",
      "barista",
      "brewing",
    ],
  },
  {
    categoryId: "cat_subscriptions",
    keywords: [
      "netflix",
      "spotify",
      "youtube premium",
      "google one",
      "icloud",
      "prime video",
      "hotstar",
      "disney",
      "adobe",
      "notion",
      "chatgpt",
      "openai",
      "canva",
      "subscription",
    ],
  },
  {
    categoryId: "cat_groceries",
    keywords: [
      "blinkit",
      "zepto",
      "bigbasket",
      "big basket",
      "dmart",
      "d mart",
      "instamart",
      "grofers",
      "grocery",
      "supermarket",
      "kirana",
      "more retail",
    ],
  },
  {
    categoryId: "cat_food",
    keywords: [
      "zomato",
      "swiggy",
      "domino",
      "pizza",
      "burger",
      "restaurant",
      "eatery",
      "biryani",
      "truffles",
      "meghana",
      "food",
      "cafe",
      "bakery",
      "eat",
    ],
  },
  {
    categoryId: "cat_transport",
    keywords: [
      "uber",
      "ola",
      "rapido",
      "metro",
      "bus",
      "auto rickshaw",
      "cab",
      "parking",
      "toll",
    ],
  },
  {
    categoryId: "cat_fuel",
    keywords: [
      "petrol",
      "diesel",
      "fuel",
      "shell",
      "indian oil",
      "hp petrol",
      "bharat petroleum",
      "cng",
    ],
  },
  {
    categoryId: "cat_rent",
    keywords: ["rent", "landlord", "nobroker", "housing society", "maintenance"],
  },
  {
    categoryId: "cat_utilities",
    keywords: [
      "electricity",
      "bescom",
      "tata power",
      "adani electricity",
      "airtel",
      "jio",
      "vodafone",
      " vi ",
      "broadband",
      "water bill",
      "gas bill",
      "utility",
    ],
  },
  {
    categoryId: "cat_entertainment",
    keywords: [
      "pvr",
      "inox",
      "bookmyshow",
      "cinema",
      "movie",
      "gaming",
      "steam",
      "playstation",
      "concert",
    ],
  },
  {
    categoryId: "cat_health",
    keywords: [
      "apollo",
      "pharmacy",
      "practo",
      "pharmeasy",
      "hospital",
      "clinic",
      "doctor",
      "cult fit",
      "cultfit",
      "gym",
      "health",
      "diagnostic",
    ],
  },
  {
    categoryId: "cat_education",
    keywords: [
      "coursera",
      "udemy",
      "unacademy",
      "byju",
      "school",
      "college",
      "tuition",
      "kindle",
      "book",
      "course",
    ],
  },
  {
    categoryId: "cat_travel",
    keywords: [
      "makemytrip",
      "goibibo",
      "airbnb",
      "indigo",
      "air india",
      "irctc",
      "hotel",
      "flight",
      "train ticket",
      "booking com",
      "oyo",
    ],
  },
  {
    categoryId: "cat_personal",
    keywords: [
      "salon",
      "spa",
      "urban company",
      "nykaa",
      "sephora",
      "barber",
      "personal care",
      "grooming",
    ],
  },
  {
    categoryId: "cat_bills",
    keywords: [
      "emi",
      "loan",
      "credit card bill",
      "insurance",
      "lic",
      "policy",
      "bill payment",
      "repayment",
    ],
  },
  {
    categoryId: "cat_shopping",
    keywords: [
      "amazon",
      "flipkart",
      "myntra",
      "ajio",
      "meesho",
      "decathlon",
      "ikea",
      "croma",
      "reliance digital",
      "shopping",
      "store",
    ],
  },
  {
    categoryId: "cat_investments",
    keywords: [
      "zerodha",
      "groww",
      "upstox",
      "mutual fund",
      "sip",
      "nifty",
      "sbi securities",
      "investment",
      "ppf",
      "elss",
    ],
  },
  {
    categoryId: "cat_transfers",
    keywords: [
      "transfer",
      "sent to",
      "received from",
      "self transfer",
      "neft",
      "imps",
      "upi to",
      "credit card bill",
      "repayment",
    ],
  },
];

export function categorizeMerchant(
  userId: string,
  merchant: string,
  type: TransactionType = "expense",
): string {
  if (type === "income") return "cat_income";
  if (type === "transfer") return "cat_transfers";
  if (type === "investment") return "cat_investments";

  const normalized = normalizeMerchant(merchant);
  const db = getDb();
  const learned = db
    .prepare(
      `SELECT pattern, category_id
       FROM category_rules
       WHERE user_id = ?
       ORDER BY priority ASC, hits DESC`,
    )
    .all(userId) as Array<{ pattern: string; category_id: string }>;

  for (const rule of learned) {
    if (!rule.pattern) continue;
    if (normalized.includes(rule.pattern) || rule.pattern.includes(normalized)) {
      db.prepare(
        "UPDATE category_rules SET hits = hits + 1, updated_at = ? WHERE user_id = ? AND pattern = ?",
      ).run(nowIso(), userId, rule.pattern);
      return rule.category_id;
    }
  }

  const padded = ` ${normalized} `;
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((keyword) => padded.includes(keyword))) {
      return rule.categoryId;
    }
  }

  return "cat_misc";
}

export function learnCategoryRule(
  userId: string,
  merchant: string,
  categoryId: string,
): void {
  const pattern = normalizeMerchant(merchant);
  if (pattern.length < 3) return;
  const db = getDb();
  db.prepare(
    `INSERT INTO category_rules (
       id, user_id, pattern, category_id, priority, source, hits, created_at, updated_at
     ) VALUES (?, ?, ?, ?, 20, 'user_correction', 1, ?, ?)
     ON CONFLICT(user_id, pattern) DO UPDATE SET
       category_id = excluded.category_id,
       priority = 20,
       source = 'user_correction',
       hits = category_rules.hits + 1,
       updated_at = excluded.updated_at`,
  ).run(randomUUID(), userId, pattern, categoryId, nowIso(), nowIso());
}
