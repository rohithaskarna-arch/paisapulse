"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOnboardedUser } from "@/lib/auth";
import { requestMeta, writeAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { nowIso } from "@/lib/date";
import { budgetSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/action-state";

function zodErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

function revalidateBudgetViews() {
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
}

export async function saveBudgetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireOnboardedUser();
  const parsed = budgetSchema.safeParse({
    id: formData.get("id") || undefined,
    categoryId: formData.get("categoryId"),
    amount: formData.get("amount"),
    month: formData.get("month"),
    warnThreshold: formData.get("warnThreshold") || 70,
    alertThreshold: formData.get("alertThreshold") || 90,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the budget details.",
      errors: zodErrors(parsed.error),
    };
  }

  const db = getDb();
  const category = db
    .prepare(
      `SELECT id, name FROM categories
       WHERE id = ? AND (user_id IS NULL OR user_id = ?) AND kind = 'expense'`,
    )
    .get(parsed.data.categoryId, user.id) as
    | { id: string; name: string }
    | undefined;
  if (!category) {
    return { status: "error", message: "Choose a valid spending category." };
  }

  const now = nowIso();
  try {
    if (parsed.data.id) {
      const existing = db
        .prepare("SELECT id FROM budgets WHERE id = ? AND user_id = ?")
        .get(parsed.data.id, user.id);
      if (!existing) {
        return { status: "error", message: "That budget could not be found." };
      }
      db.prepare(
        `UPDATE budgets SET
           category_id = ?, amount_paise = ?, month = ?,
           warn_threshold = ?, alert_threshold = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      ).run(
        parsed.data.categoryId,
        parsed.data.amount,
        parsed.data.month,
        parsed.data.warnThreshold,
        parsed.data.alertThreshold,
        now,
        parsed.data.id,
        user.id,
      );
      writeAudit(user.id, "budget.updated", "budget", parsed.data.id, {
        category: category.name,
        amountPaise: parsed.data.amount,
        month: parsed.data.month,
      }, await requestMeta());
    } else {
      const id = randomUUID();
      db.prepare(
        `INSERT INTO budgets (
           id, user_id, category_id, amount_paise, month, warn_threshold,
           alert_threshold, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, category_id, month) DO UPDATE SET
           amount_paise = excluded.amount_paise,
           warn_threshold = excluded.warn_threshold,
           alert_threshold = excluded.alert_threshold,
           updated_at = excluded.updated_at`,
      ).run(
        id,
        user.id,
        parsed.data.categoryId,
        parsed.data.amount,
        parsed.data.month,
        parsed.data.warnThreshold,
        parsed.data.alertThreshold,
        now,
        now,
      );
      writeAudit(user.id, "budget.created", "budget", id, {
        category: category.name,
        amountPaise: parsed.data.amount,
        month: parsed.data.month,
      }, await requestMeta());
    }
  } catch (error) {
    console.error("save_budget_failed", error);
    return { status: "error", message: "We couldn’t save that budget." };
  }

  revalidateBudgetViews();
  return { status: "success", message: "Budget saved." };
}

export async function deleteBudgetAction(formData: FormData): Promise<void> {
  const user = await requireOnboardedUser();
  const id = String(formData.get("id") ?? "");
  if (id) {
    getDb()
      .prepare("DELETE FROM budgets WHERE id = ? AND user_id = ?")
      .run(id, user.id);
    writeAudit(user.id, "budget.deleted", "budget", id, {}, await requestMeta());
    revalidateBudgetViews();
  }
  redirect("/budgets?deleted=1");
}
