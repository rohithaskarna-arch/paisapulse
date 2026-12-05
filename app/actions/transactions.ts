"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOnboardedUser } from "@/lib/auth";
import { requestMeta, writeAudit } from "@/lib/audit";
import { categorizeMerchant, learnCategoryRule } from "@/lib/categorize";
import { getDb } from "@/lib/db";
import { localDateTimeToIso, monthKey, nowIso, todayIST } from "@/lib/date";
import { evaluateBudgetAlerts } from "@/lib/notifications";
import { transactionSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/action-state";
import type { TransactionRow } from "@/lib/types";

function zodErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

function revalidateMoneyViews() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/analytics");
  revalidatePath("/budgets");
  revalidatePath("/subscriptions");
  revalidatePath("/reports");
}

export async function saveTransactionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireOnboardedUser();
  const meta = await requestMeta();
  const parsed = transactionSchema.safeParse({
    id: formData.get("id") || undefined,
    merchant: formData.get("merchant"),
    amount: formData.get("amount"),
    type: formData.get("type"),
    categoryId: formData.get("categoryId"),
    paymentMethod: formData.get("paymentMethod"),
    occurredOn: formData.get("occurredOn"),
    occurredTime: formData.get("occurredTime") || "12:00",
    accountId: formData.get("accountId") || "",
    notes: formData.get("notes") || "",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      errors: zodErrors(parsed.error),
    };
  }

  const db = getDb();
  const input = parsed.data;
  if (input.accountId) {
    const account = db
      .prepare("SELECT id FROM bank_accounts WHERE id = ? AND user_id = ?")
      .get(input.accountId, user.id);
    if (!account) {
      return { status: "error", message: "That account could not be found." };
    }
  }

  const categoryId =
    input.categoryId === "auto"
      ? categorizeMerchant(user.id, input.merchant, input.type)
      : input.categoryId;
  const category = db
    .prepare("SELECT id, kind FROM categories WHERE id = ? AND (user_id IS NULL OR user_id = ?)")
    .get(categoryId, user.id) as { id: string; kind: string } | undefined;
  if (!category) {
    return {
      status: "error",
      message: "Choose a valid category.",
      errors: { categoryId: ["Choose a category"] },
    };
  }

  const now = nowIso();
  const occurredAt = localDateTimeToIso(input.occurredOn, input.occurredTime);

  try {
    if (input.id) {
      const existing = db
        .prepare(
          "SELECT * FROM transactions WHERE id = ? AND user_id = ? AND deleted_at IS NULL",
        )
        .get(input.id, user.id) as TransactionRow | undefined;
      if (!existing) {
        return { status: "error", message: "That transaction no longer exists." };
      }
      db.prepare(
        `UPDATE transactions SET
           account_id = ?, category_id = ?, merchant = ?, amount_paise = ?,
           type = ?, payment_method = ?, occurred_at = ?, occurred_on = ?,
           notes = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      ).run(
        input.accountId || null,
        categoryId,
        input.merchant,
        input.amount,
        input.type,
        input.paymentMethod,
        occurredAt,
        input.occurredOn,
        input.notes || null,
        now,
        input.id,
        user.id,
      );
      if (existing.category_id !== categoryId) {
        learnCategoryRule(user.id, input.merchant, categoryId);
      }
      writeAudit(user.id, "transaction.updated", "transaction", input.id, {
        amountPaise: input.amount,
        categoryId,
        type: input.type,
      }, meta);
      if (input.type === "expense") {
        evaluateBudgetAlerts(user.id, categoryId, monthKey(input.occurredOn));
      }
    } else {
      const id = randomUUID();
      db.prepare(
        `INSERT INTO transactions (
           id, user_id, account_id, category_id, merchant, amount_paise, type,
           payment_method, occurred_at, occurred_on, notes, source,
           external_id, dedupe_key, is_demo, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'manual', NULL, NULL, 0, ?, ?)`,
      ).run(
        id,
        user.id,
        input.accountId || null,
        categoryId,
        input.merchant,
        input.amount,
        input.type,
        input.paymentMethod,
        occurredAt,
        input.occurredOn,
        input.notes || null,
        now,
        now,
      );
      writeAudit(user.id, "transaction.created", "transaction", id, {
        amountPaise: input.amount,
        categoryId,
        type: input.type,
        source: "manual",
      }, meta);
      if (input.type === "expense") {
        evaluateBudgetAlerts(user.id, categoryId, monthKey(input.occurredOn));
      }
    }
  } catch (error) {
    console.error("save_transaction_failed", error);
    return {
      status: "error",
      message: "We couldn’t save that transaction. Please try again.",
    };
  }

  revalidateMoneyViews();
  return {
    status: "success",
    message: input.id ? "Transaction updated." : "Transaction added.",
  };
}

export async function deleteTransactionAction(formData: FormData): Promise<void> {
  const user = await requireOnboardedUser();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/transactions");
  const db = getDb();
  const existing = db
    .prepare(
      "SELECT id, merchant, amount_paise FROM transactions WHERE id = ? AND user_id = ? AND deleted_at IS NULL",
    )
    .get(id, user.id) as
    | { id: string; merchant: string; amount_paise: number }
    | undefined;
  if (existing) {
    db.prepare(
      "UPDATE transactions SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    ).run(nowIso(), nowIso(), id, user.id);
    writeAudit(user.id, "transaction.deleted", "transaction", id, {
      merchant: existing.merchant,
      amountPaise: existing.amount_paise,
    }, await requestMeta());
    revalidateMoneyViews();
  }
  redirect("/transactions?deleted=1");
}

export async function recategorizeTransactionAction(
  formData: FormData,
): Promise<void> {
  const user = await requireOnboardedUser();
  const id = String(formData.get("id") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const db = getDb();
  const existing = db
    .prepare(
      "SELECT merchant FROM transactions WHERE id = ? AND user_id = ? AND deleted_at IS NULL",
    )
    .get(id, user.id) as { merchant: string } | undefined;
  if (!existing || !categoryId) redirect("/transactions");
  db.prepare(
    "UPDATE transactions SET category_id = ?, updated_at = ? WHERE id = ? AND user_id = ?",
  ).run(categoryId, nowIso(), id, user.id);
  learnCategoryRule(user.id, existing.merchant, categoryId);
  writeAudit(user.id, "transaction.recategorized", "transaction", id, {
    categoryId,
    learnedFrom: existing.merchant,
  }, await requestMeta());
  revalidateMoneyViews();
  redirect("/transactions?recategorized=1");
}

export async function quickAddDemoExpenseAction(): Promise<void> {
  const user = await requireOnboardedUser();
  if (!user.isDemo) redirect("/transactions");
  const db = getDb();
  const id = randomUUID();
  const now = nowIso();
  const today = todayIST();
  db.prepare(
    `INSERT INTO transactions (
       id, user_id, account_id, category_id, merchant, amount_paise, type,
       payment_method, occurred_at, occurred_on, notes, source,
       external_id, dedupe_key, is_demo, created_at, updated_at
     ) VALUES (?, ?, NULL, 'cat_coffee', 'Demo Café', 18000, 'expense',
       'upi', ?, ?, 'Quick demo expense', 'demo', NULL, NULL, 1, ?, ?)`,
  ).run(
    id,
    user.id,
    localDateTimeToIso(today, "12:00"),
    today,
    now,
    now,
  );
  evaluateBudgetAlerts(user.id, "cat_coffee", monthKey(today));
  revalidateMoneyViews();
  redirect("/dashboard?added=1");
}
