"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  destroyCurrentSession,
  requireOnboardedUser,
  revokeOtherSessions,
} from "@/lib/auth";
import { requestMeta, writeAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { nowIso } from "@/lib/date";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  bankAccountSchema,
  changePasswordSchema,
  deleteAccountSchema,
  profileSchema,
} from "@/lib/validation";
import type { ActionState } from "@/lib/action-state";

function zodErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

function revalidateSettings() {
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/budgets");
}

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireOnboardedUser();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    monthlyIncome: formData.get("monthlyIncome"),
    savingsTarget: formData.get("savingsTarget"),
    salaryCreditDay: formData.get("salaryCreditDay"),
    budgetMethod: formData.get("budgetMethod"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check your profile details.",
      errors: zodErrors(parsed.error),
    };
  }
  const now = nowIso();
  const db = getDb();
  const update = db.transaction(() => {
    db.prepare("UPDATE users SET name = ?, updated_at = ? WHERE id = ?").run(
      parsed.data.name,
      now,
      user.id,
    );
    db.prepare(
      `UPDATE profiles SET
         monthly_income_paise = ?, savings_target_paise = ?,
         salary_credit_day = ?, budget_method = ?, updated_at = ?
       WHERE user_id = ?`,
    ).run(
      parsed.data.monthlyIncome,
      parsed.data.savingsTarget,
      parsed.data.salaryCreditDay,
      parsed.data.budgetMethod,
      now,
      user.id,
    );
  });
  update();
  writeAudit(user.id, "profile.updated", "profile", user.id, {
    incomePaise: parsed.data.monthlyIncome,
    savingsTargetPaise: parsed.data.savingsTarget,
  }, await requestMeta());
  revalidateSettings();
  return { status: "success", message: "Profile updated." };
}

export async function addBankAccountAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireOnboardedUser();
  const parsed = bankAccountSchema.safeParse({
    name: formData.get("name"),
    institution: formData.get("institution"),
    accountType: formData.get("accountType"),
    last4: formData.get("last4"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the account details.",
      errors: zodErrors(parsed.error),
    };
  }
  const db = getDb();
  const count = (
    db
      .prepare("SELECT COUNT(*) AS count FROM bank_accounts WHERE user_id = ?")
      .get(user.id) as { count: number }
  ).count;
  const now = nowIso();
  const id = randomUUID();
  db.prepare(
    `INSERT INTO bank_accounts (
       id, user_id, name, institution, account_type, last4, balance_paise,
       source, is_primary, is_demo, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, 0, 'manual', ?, 0, ?, ?)`,
  ).run(
    id,
    user.id,
    parsed.data.name,
    parsed.data.institution,
    parsed.data.accountType,
    parsed.data.last4,
    count === 0 ? 1 : 0,
    now,
    now,
  );
  writeAudit(user.id, "bank_account.created", "bank_account", id, {
    institution: parsed.data.institution,
    last4: parsed.data.last4,
  }, await requestMeta());
  revalidateSettings();
  revalidatePath("/transactions");
  return { status: "success", message: "Account added." };
}

export async function removeBankAccountAction(formData: FormData): Promise<void> {
  const user = await requireOnboardedUser();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/settings");
  const db = getDb();
  const existing = db
    .prepare("SELECT id, is_primary FROM bank_accounts WHERE id = ? AND user_id = ?")
    .get(id, user.id) as { id: string; is_primary: number } | undefined;
  if (existing) {
    db.prepare("DELETE FROM bank_accounts WHERE id = ? AND user_id = ?").run(
      id,
      user.id,
    );
    if (existing.is_primary === 1) {
      const next = db
        .prepare(
          "SELECT id FROM bank_accounts WHERE user_id = ? ORDER BY created_at ASC LIMIT 1",
        )
        .get(user.id) as { id: string } | undefined;
      if (next) {
        db.prepare("UPDATE bank_accounts SET is_primary = 1 WHERE id = ?").run(next.id);
      }
    }
    writeAudit(user.id, "bank_account.deleted", "bank_account", id, {}, await requestMeta());
  }
  revalidateSettings();
  revalidatePath("/transactions");
  redirect("/settings?accountRemoved=1");
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireOnboardedUser();
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the password fields.",
      errors: zodErrors(parsed.error),
    };
  }
  const db = getDb();
  const row = db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(user.id) as { password_hash: string };
  if (!verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    return {
      status: "error",
      message: "Your current password is incorrect.",
      errors: { currentPassword: ["Incorrect password"] },
    };
  }
  db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(
    hashPassword(parsed.data.newPassword),
    nowIso(),
    user.id,
  );
  await revokeOtherSessions(user.id);
  writeAudit(user.id, "auth.password_changed", "user", user.id, {}, await requestMeta());
  revalidatePath("/settings");
  return { status: "success", message: "Password changed. Other sessions were signed out." };
}

export async function revokeOtherSessionsAction(): Promise<void> {
  const user = await requireOnboardedUser();
  await revokeOtherSessions(user.id);
  writeAudit(user.id, "auth.sessions_revoked", "session", null, {}, await requestMeta());
  revalidatePath("/settings");
  redirect("/settings?sessionsRevoked=1");
}

export async function deleteAccountAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireOnboardedUser();
  const parsed = deleteAccountSchema.safeParse({
    password: formData.get("password"),
    confirmation: formData.get("confirmation"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Account deletion needs both confirmations.",
      errors: zodErrors(parsed.error),
    };
  }
  const db = getDb();
  const row = db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(user.id) as { password_hash: string };
  if (!verifyPassword(parsed.data.password, row.password_hash)) {
    return {
      status: "error",
      message: "That password doesn’t match.",
      errors: { password: ["Incorrect password"] },
    };
  }
  writeAudit(user.id, "account.deleted", "user", user.id, {}, await requestMeta());
  db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
  await destroyCurrentSession();
  redirect("/?accountDeleted=1");
}
