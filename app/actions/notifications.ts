"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOnboardedUser } from "@/lib/auth";
import { requestMeta, writeAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { nowIso, todayIST } from "@/lib/date";
import {
  generateNightlyReport,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/notifications";
import { sendEmail } from "@/lib/email";
import { preferencesSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/action-state";

function zodErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

export async function updateNotificationPreferencesAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireOnboardedUser();
  const parsed = preferencesSchema.safeParse({
    morningBudgetEnabled: formData.get("morningBudgetEnabled") || undefined,
    morningTime: formData.get("morningTime") || "08:00",
    nightlyReportEnabled: formData.get("nightlyReportEnabled") || undefined,
    nightlyTime: formData.get("nightlyTime") || "21:00",
    weeklyReportEnabled: formData.get("weeklyReportEnabled") || undefined,
    monthlyReportEnabled: formData.get("monthlyReportEnabled") || undefined,
    budgetAlertsEnabled: formData.get("budgetAlertsEnabled") || undefined,
    emailEnabled: formData.get("emailEnabled") || undefined,
    pushEnabled: formData.get("pushEnabled") || undefined,
    quietHoursStart: formData.get("quietHoursStart") || "22:30",
    quietHoursEnd: formData.get("quietHoursEnd") || "07:30",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Check your notification times.",
      errors: zodErrors(parsed.error),
    };
  }
  const value = parsed.data;
  const db = getDb();
  db.prepare(
    `UPDATE user_preferences SET
       morning_budget_enabled = ?, morning_time = ?,
       nightly_report_enabled = ?, nightly_time = ?,
       weekly_report_enabled = ?, monthly_report_enabled = ?,
       budget_alerts_enabled = ?, email_enabled = ?,
       quiet_hours_start = ?, quiet_hours_end = ?, updated_at = ?
     WHERE user_id = ?`,
  ).run(
    value.morningBudgetEnabled === "on" ? 1 : 0,
    value.morningTime,
    value.nightlyReportEnabled === "on" ? 1 : 0,
    value.nightlyTime,
    value.weeklyReportEnabled === "on" ? 1 : 0,
    value.monthlyReportEnabled === "on" ? 1 : 0,
    value.budgetAlertsEnabled === "on" ? 1 : 0,
    value.emailEnabled === "on" ? 1 : 0,
    value.quietHoursStart,
    value.quietHoursEnd,
    nowIso(),
    user.id,
  );
  db.prepare(
    `INSERT INTO user_consents (user_id, consent_type, granted, version, updated_at)
     VALUES (?, 'notifications', ?, '1.0', ?)
     ON CONFLICT(user_id, consent_type) DO UPDATE SET
       granted = excluded.granted, updated_at = excluded.updated_at`,
  ).run(user.id, value.emailEnabled === "on" ? 1 : 0, nowIso());
  writeAudit(user.id, "preferences.notifications_updated", "preferences", user.id, {
    morning: value.morningBudgetEnabled === "on",
    nightly: value.nightlyReportEnabled === "on",
    email: value.emailEnabled === "on",
  }, await requestMeta());
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  return { status: "success", message: "Notification preferences saved." };
}

export async function markReadAction(formData: FormData): Promise<void> {
  const user = await requireOnboardedUser();
  const id = String(formData.get("id") ?? "");
  if (id) {
    markNotificationRead(user.id, id);
    revalidatePath("/notifications");
  }
  redirect("/notifications");
}

export async function markAllReadAction(): Promise<void> {
  const user = await requireOnboardedUser();
  markAllNotificationsRead(user.id);
  revalidatePath("/notifications");
  redirect("/notifications?allRead=1");
}

export async function previewNightlyAction(): Promise<void> {
  const user = await requireOnboardedUser();
  await generateNightlyReport(user.id, todayIST());
  writeAudit(user.id, "notifications.nightly_previewed", "notification", null, {}, await requestMeta());
  revalidatePath("/notifications");
  revalidatePath("/reports");
  redirect("/notifications?nightly=1");
}

export async function sendTestEmailAction(
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireOnboardedUser();
  const result = await sendEmail({
    to: user.email,
    subject: "PaisaPulse email notifications are on",
    text: `Hi ${user.name},\n\nThis is a test from PaisaPulse. Your nightly recap, weekly report and budget alerts can arrive here when email notifications are enabled.\n\nYou can change this any time in Notifications.`,
  });
  if (result.skipped) {
    return {
      status: "error",
      message:
        "Email delivery isn’t configured on this deployment. Add RESEND_API_KEY and EMAIL_FROM to activate it. In-app notifications still work.",
    };
  }
  if (!result.sent) {
    return {
      status: "error",
      message: result.error ?? "The test email could not be sent.",
    };
  }
  return { status: "success", message: "Test email sent. Check your inbox." };
}
