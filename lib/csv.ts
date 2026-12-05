import "server-only";

import { randomUUID } from "node:crypto";
import { parse, isValid } from "date-fns";
import { getDb } from "@/lib/db";
import { categorizeMerchant } from "@/lib/categorize";
import { localDateTimeToIso, monthKey, nowIso, todayIST } from "@/lib/date";
import { parseINRToPaise } from "@/lib/money";
import { sha256 } from "@/lib/password";
import { normalizeMerchant } from "@/lib/utils";
import { evaluateBudgetAlerts } from "@/lib/notifications";
import type { PaymentMethod, TransactionType } from "@/lib/types";

export interface ImportResult {
  imported: number;
  duplicates: number;
  skipped: number;
  totalRows: number;
  errors: string[];
  detectedColumns: string[];
  touchedCategories: string[];
}

interface ColumnMap {
  date: number;
  merchant: number;
  amount: number;
  debit: number;
  credit: number;
  type: number;
  category: number;
  paymentMethod: number;
  notes: number;
  time: number;
  externalId: number;
}

const HEADER_ALIASES: Record<keyof ColumnMap, string[]> = {
  date: [
    "date",
    "transactiondate",
    "txndate",
    "valuedate",
    "postingdate",
    "posteddate",
    "transactiondatetime",
  ],
  merchant: [
    "description",
    "narration",
    "particulars",
    "merchant",
    "details",
    "transactiondetails",
    "remarks",
    "payee",
  ],
  amount: ["amount", "transactionamount", "value", "amountinr", "amt"],
  debit: ["debit", "withdrawal", "withdrawals", "debitamount", "dr", "paidout"],
  credit: ["credit", "deposit", "deposits", "creditamount", "cr", "paidin"],
  type: ["type", "transactiontype", "drcr", "debitcredit", "direction"],
  category: ["category", "categoryname", "tag"],
  paymentMethod: ["paymentmethod", "mode", "channel", "paymentmode", "method"],
  notes: ["notes", "note", "memo", "comment"],
  time: ["time", "transactiontime"],
  externalId: ["transactionid", "txnid", "reference", "referenceno", "utr", "chequeno"],
};

function normalizeHeader(value: string): string {
  return value
    .replace(/^\uFEFF/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const candidates = [",", ";", "\t", "|"];
  let best = ",";
  let bestCount = 0;
  for (const delimiter of candidates) {
    let count = 0;
    let quoted = false;
    for (let index = 0; index < firstLine.length; index += 1) {
      const char = firstLine[index];
      if (char === '"') quoted = !quoted;
      if (!quoted && char === delimiter) count += 1;
    }
    if (count > bestCount) {
      best = delimiter;
      bestCount = count;
    }
  }
  return best;
}

export function parseCsvText(text: string): string[][] {
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (quoted) {
      if (char === '"' && next === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
    } else if (char === "\r") {
      if (next === "\n") index += 1;
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  }
  return rows;
}

function buildColumnMap(headers: string[]): ColumnMap {
  const normalized = headers.map(normalizeHeader);
  const map = {} as ColumnMap;
  for (const key of Object.keys(HEADER_ALIASES) as Array<keyof ColumnMap>) {
    map[key] = normalized.findIndex((header) =>
      HEADER_ALIASES[key].includes(header),
    );
  }
  return map;
}

function parseDateCell(raw: string): string | null {
  const value = raw.trim().split(" ")[0];
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  if (/^\d{5}$/.test(value)) {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const date = new Date(excelEpoch.getTime() + Number(value) * 86_400_000);
    if (isValid(date)) return date.toISOString().slice(0, 10);
  }
  const formats = [
    "dd/MM/yyyy",
    "d/M/yyyy",
    "dd-MM-yyyy",
    "d-M-yyyy",
    "dd/MM/yy",
    "dd-MM-yy",
    "dd MMM yyyy",
    "d MMM yyyy",
    "dd MMMM yyyy",
    "MMM d, yyyy",
    "MM/dd/yyyy",
    "yyyy/MM/dd",
    "dd.MM.yyyy",
  ];
  for (const format of formats) {
    const parsed = parse(value, format, new Date());
    if (isValid(parsed)) {
      const year = parsed.getFullYear();
      if (year < 2000 || year > 2100) continue;
      return `${year}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(
        parsed.getDate(),
      ).padStart(2, "0")}`;
    }
  }
  return null;
}

function parseTimeCell(raw: string): string {
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return "12:00";
  const hour = Math.min(23, Number(match[1]));
  const minute = Math.min(59, Number(match[2]));
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function inferPaymentMethod(raw: string): PaymentMethod {
  const value = raw.toLowerCase();
  if (value.includes("upi") || value.includes("gpay") || value.includes("phonepe") || value.includes("paytm")) {
    return "upi";
  }
  if (value.includes("credit") || /\bcc\b/.test(value)) return "credit_card";
  if (value.includes("debit") || /\bdc\b/.test(value)) return "debit_card";
  if (
    value.includes("netbank") ||
    value.includes("net bank") ||
    value.includes("neft") ||
    value.includes("imps") ||
    value.includes("transfer")
  ) {
    return "net_banking";
  }
  if (value.includes("cash")) return "cash";
  if (value.includes("mandate") || value.includes("nach") || value.includes("auto")) {
    return "auto_debit";
  }
  return "other";
}

function inferType(
  rawType: string,
  rawAmount: string,
  debit: number,
  credit: number,
): { type: TransactionType; amount: number } | null {
  if (debit > 0) return { type: "expense", amount: debit };
  if (credit > 0) return { type: "income", amount: credit };

  const typeText = rawType.toLowerCase();
  const amountText = rawAmount.toLowerCase();
  let amount = 0;
  try {
    amount = Math.abs(parseINRToPaise(rawAmount));
  } catch {
    return null;
  }
  if (amount <= 0) return null;

  if (typeText.includes("refund") || typeText.includes("reversal")) {
    return { type: "refund", amount };
  }
  if (
    typeText.includes("investment") ||
    typeText.includes("sip") ||
    typeText.includes("mutual fund")
  ) {
    return { type: "investment", amount };
  }
  if (
    typeText.includes("transfer") ||
    typeText.includes("self") ||
    typeText.includes("credit card bill") ||
    typeText.includes("repayment")
  ) {
    return { type: "transfer", amount };
  }
  if (
    typeText.includes("credit") ||
    typeText.includes("income") ||
    typeText.includes("salary") ||
    /\bcr\b/.test(typeText) ||
    amountText.includes("cr")
  ) {
    return { type: "income", amount };
  }
  return { type: "expense", amount };
}

function matchCategory(
  rawCategory: string,
  userId: string,
  merchant: string,
  type: TransactionType,
): { id: string; name: string } {
  const db = getDb();
  const normalized = rawCategory.trim().toLowerCase();
  if (normalized) {
    const match = db
      .prepare(
        `SELECT id, name FROM categories
         WHERE (user_id IS NULL OR user_id = ?)
           AND (lower(name) = ? OR lower(slug) = ?)
         LIMIT 1`,
      )
      .get(userId, normalized, normalized) as { id: string; name: string } | undefined;
    if (match) return match;
    const partial = db
      .prepare(
        `SELECT id, name FROM categories
         WHERE (user_id IS NULL OR user_id = ?)
           AND (lower(name) LIKE ? OR lower(slug) LIKE ?)
         LIMIT 1`,
      )
      .get(userId, `%${normalized}%`, `%${normalized}%`) as
      | { id: string; name: string }
      | undefined;
    if (partial) return partial;
  }
  const categoryId = categorizeMerchant(userId, merchant, type);
  const category = db
    .prepare("SELECT id, name FROM categories WHERE id = ?")
    .get(categoryId) as { id: string; name: string };
  return category;
}

export function importTransactionsCsv(
  userId: string,
  csvText: string,
  accountId?: string,
): ImportResult {
  const result: ImportResult = {
    imported: 0,
    duplicates: 0,
    skipped: 0,
    totalRows: 0,
    errors: [],
    detectedColumns: [],
    touchedCategories: [],
  };
  if (!csvText.trim()) {
    result.errors.push("The file is empty.");
    return result;
  }
  if (csvText.length > 5_000_000) {
    result.errors.push("File is too large. Import files under 5 MB.");
    return result;
  }

  const db = getDb();
  if (accountId) {
    const account = db
      .prepare("SELECT id FROM bank_accounts WHERE id = ? AND user_id = ?")
      .get(accountId, userId);
    if (!account) {
      result.errors.push("The selected account could not be found.");
      return result;
    }
  }

  const rows = parseCsvText(csvText);
  if (rows.length < 2) {
    result.errors.push("No transaction rows were found. Include a header row.");
    return result;
  }

  const headers = rows[0];
  const map = buildColumnMap(headers);
  const detected = Object.entries(map)
    .filter(([, index]) => index >= 0)
    .map(([key]) => key);
  result.detectedColumns = detected;

  if (map.date < 0 || map.merchant < 0) {
    result.errors.push(
      "Could not find date and description columns. Rename headers to Date and Description.",
    );
    return result;
  }
  if (map.amount < 0 && map.debit < 0 && map.credit < 0) {
    result.errors.push(
      "Could not find an amount, debit, or credit column. Add one of those headers.",
    );
    return result;
  }

  const dataRows = rows.slice(1);
  result.totalRows = dataRows.length;
  if (dataRows.length > 3000) {
    result.errors.push("Import is limited to 3,000 rows per file.");
    return result;
  }

  const insert = db.prepare(
    `INSERT OR IGNORE INTO transactions (
       id, user_id, account_id, category_id, merchant, amount_paise, type,
       payment_method, occurred_at, occurred_on, notes, source, external_id,
       dedupe_key, is_demo, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'csv', ?, ?, 0, ?, ?)`,
  );
  const touched = new Set<string>();
  const now = nowIso();
  const runImport = db.transaction(() => {
    dataRows.forEach((row, rowIndex) => {
      const line = rowIndex + 2;
      const date = parseDateCell(row[map.date] ?? "");
      if (!date) {
        result.skipped += 1;
        if (result.errors.length < 8) {
          result.errors.push(`Row ${line}: could not read the date.`);
        }
        return;
      }
      const merchant = (row[map.merchant] ?? "").trim().replace(/\s+/g, " ");
      if (!merchant) {
        result.skipped += 1;
        if (result.errors.length < 8) {
          result.errors.push(`Row ${line}: description is empty.`);
        }
        return;
      }

      const debit =
        map.debit >= 0 ? safeAmount(row[map.debit] ?? "") : 0;
      const credit =
        map.credit >= 0 ? safeAmount(row[map.credit] ?? "") : 0;
      const rawAmount = map.amount >= 0 ? (row[map.amount] ?? "") : "";
      const rawType = map.type >= 0 ? (row[map.type] ?? "") : "";
      const typeResult = inferType(rawType, rawAmount, debit, credit);
      if (!typeResult || typeResult.amount <= 0) {
        result.skipped += 1;
        if (result.errors.length < 8) {
          result.errors.push(`Row ${line}: could not read the amount.`);
        }
        return;
      }

      const category = matchCategory(
        map.category >= 0 ? (row[map.category] ?? "") : "",
        userId,
        merchant,
        typeResult.type,
      );
      const methodRaw =
        map.paymentMethod >= 0 ? (row[map.paymentMethod] ?? "") : "";
      const paymentMethod = inferPaymentMethod(methodRaw);
      const time =
        map.time >= 0 ? parseTimeCell(row[map.time] ?? "") : "12:00";
      const notes = map.notes >= 0 ? (row[map.notes] ?? "").trim() : "";
      const externalId =
        map.externalId >= 0 ? (row[map.externalId] ?? "").trim() : "";
      const dedupeKey = sha256(
        [
          date,
          typeResult.amount,
          normalizeMerchant(merchant),
          typeResult.type,
          paymentMethod,
          accountId ?? "unassigned",
        ].join("|"),
      );
      const id = randomUUID();
      const occurredAt = localDateTimeToIso(date, time);
      const insertResult = insert.run(
        id,
        userId,
        accountId || null,
        category.id,
        merchant,
        typeResult.amount,
        typeResult.type,
        paymentMethod,
        occurredAt,
        date,
        notes || null,
        externalId || null,
        dedupeKey,
        now,
        now,
      );
      if (insertResult.changes === 0) {
        result.duplicates += 1;
      } else {
        result.imported += 1;
        touched.add(category.id);
        if (typeResult.type === "expense") {
          evaluateBudgetAlerts(userId, category.id, monthKey(date));
        }
      }
    });
  });
  runImport();
  result.touchedCategories = Array.from(touched);
  if (result.imported === 0 && result.duplicates > 0) {
    result.errors.push(
      "Every valid row already exists in PaisaPulse, so nothing was imported twice.",
    );
  }
  return result;
}

function safeAmount(raw: string): number {
  if (!raw.trim()) return 0;
  try {
    return Math.abs(parseINRToPaise(raw));
  } catch {
    return 0;
  }
}

export const CSV_TEMPLATE = `Date,Description,Amount,Type,Category,Payment Method,Notes
${todayIST()},Blue Tokai Coffee,250,expense,Coffee & beverages,UPI,Morning coffee
${todayIST()},Blinkit,600,expense,Groceries,UPI,Weekly groceries
${todayIST()},Zomato,400,expense,Food & dining,UPI,Lunch
`;
