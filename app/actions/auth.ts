"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createSession,
  destroyCurrentSession,
  getSessionUser,
  setSessionCookie,
} from "@/lib/auth";
import { requestMeta, writeAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { hashPassword, hashToken, randomToken, verifyPassword } from "@/lib/password";
import { nowIso } from "@/lib/date";
import {
  consumeRateLimit,
  rateLimitKey,
} from "@/lib/rate-limit";
import {
  forgotPasswordSchema,
  loginSchema,
  onboardingSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/validation";
import type { ActionState } from "@/lib/action-state";
import { sendEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";

function zodErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

export async function signupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const meta = await requestMeta();
  const limit = consumeRateLimit(
    rateLimitKey("signup", meta.ip ?? "unknown"),
    8,
    60 * 60 * 1000,
  );
  if (!limit.allowed) {
    return {
      status: "error",
      message: "Too many signup attempts. Please try again in a little while.",
    };
  }

  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    consent: formData.get("consent"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      errors: zodErrors(parsed.error),
    };
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(parsed.data.email);
  if (existing) {
    return {
      status: "error",
      message: "An account with this email already exists. Try signing in instead.",
      errors: { email: ["This email is already registered"] },
    };
  }

  const userId = randomUUID();
  const now = nowIso();
  try {
    const create = db.transaction(() => {
      db.prepare(
        `INSERT INTO users (id, email, password_hash, name, is_demo, created_at, updated_at)
         VALUES (?, ?, ?, ?, 0, ?, ?)`,
      ).run(
        userId,
        parsed.data.email,
        hashPassword(parsed.data.password),
        parsed.data.name,
        now,
        now,
      );
      db.prepare(
        `INSERT INTO profiles (
           user_id, monthly_income_paise, savings_target_paise, salary_credit_day,
           budget_method, onboarding_complete, timezone, currency, consented_at, updated_at
         ) VALUES (?, 0, 0, 1, 'calendar_30', 0, 'Asia/Kolkata', 'INR', ?, ?)`,
      ).run(userId, now, now);
      db.prepare(
        `INSERT INTO user_preferences (user_id, updated_at) VALUES (?, ?)`,
      ).run(userId, now);
      db.prepare(
        `INSERT INTO user_consents (user_id, consent_type, granted, version, updated_at)
         VALUES (?, 'data_processing', 1, '1.0', ?)`,
      ).run(userId, now);
      db.prepare(
        `INSERT INTO user_consents (user_id, consent_type, granted, version, updated_at)
         VALUES (?, 'notifications', 0, '1.0', ?)`,
      ).run(userId, now);
      db.prepare(
        `INSERT INTO user_consents (user_id, consent_type, granted, version, updated_at)
         VALUES (?, 'account_aggregator', 0, '1.0', ?)`,
      ).run(userId, now);
    });
    create();

    const session = createSession(userId, meta);
    await setSessionCookie(session.token);
    writeAudit(userId, "auth.signup", "user", userId, {}, meta);
    createNotification(userId, {
      type: "welcome",
      title: "Welcome to PaisaPulse",
      body: "Your money has a story. We’re here to help you read it — one day at a time.",
      dedupeKey: `welcome:${userId}`,
    });
  } catch (error) {
    console.error("signup_failed", error);
    return {
      status: "error",
      message: "We couldn’t create your account. Please try again.",
    };
  }

  redirect("/onboarding");
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const meta = await requestMeta();
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Enter your email and password.",
      errors: zodErrors(parsed.error),
    };
  }

  const limit = consumeRateLimit(
    rateLimitKey("login", `${meta.ip ?? "unknown"}:${parsed.data.email}`),
    10,
    15 * 60 * 1000,
  );
  if (!limit.allowed) {
    return {
      status: "error",
      message: `Too many attempts. Please try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minutes.`,
    };
  }

  const db = getDb();
  const user = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.password_hash, p.onboarding_complete
       FROM users u JOIN profiles p ON p.user_id = u.id
       WHERE u.email = ? LIMIT 1`,
    )
    .get(parsed.data.email) as
    | {
        id: string;
        email: string;
        name: string;
        password_hash: string;
        onboarding_complete: number;
      }
    | undefined;

  const dummyHash =
    "scrypt$16384$8$1$cGFpc2FwdWxzZWR1bW15$" +
    "J1Y2h5bG9naWNhbGx5aW52YWxpZGhhc2hmb3J0aW1pbmdzYWZldHk";
  const valid = verifyPassword(
    parsed.data.password,
    user?.password_hash ?? dummyHash,
  );
  if (!user || !valid) {
    writeAudit(null, "auth.login_failed", "user", user?.id ?? null, {
      email: parsed.data.email,
    }, meta);
    return {
      status: "error",
      message: "That email or password doesn’t match. Please try again.",
    };
  }

  const session = createSession(user.id, meta);
  await setSessionCookie(session.token);
  writeAudit(user.id, "auth.login", "user", user.id, {}, meta);
  redirect(user.onboarding_complete ? "/dashboard" : "/onboarding");
}

export async function logoutAction(): Promise<void> {
  const user = await getSessionUser();
  if (user) {
    writeAudit(user.id, "auth.logout", "user", user.id, {}, await requestMeta());
  }
  await destroyCurrentSession();
  redirect("/");
}

export async function forgotPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const meta = await requestMeta();
  const limit = consumeRateLimit(
    rateLimitKey("forgot", meta.ip ?? "unknown"),
    5,
    60 * 60 * 1000,
  );
  if (!limit.allowed) {
    return {
      status: "error",
      message: "Too many reset requests. Please try again later.",
    };
  }
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Enter a valid email address.",
      errors: zodErrors(parsed.error),
    };
  }

  const db = getDb();
  const user = db
    .prepare("SELECT id, name FROM users WHERE email = ? LIMIT 1")
    .get(parsed.data.email) as { id: string; name: string } | undefined;
  let resetUrl: string | undefined;
  if (user) {
    const token = randomToken(32);
    const now = nowIso();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    db.prepare(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(randomUUID(), user.id, hashToken(token), expiresAt, now);
    const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    resetUrl = `${base}/reset-password?token=${encodeURIComponent(token)}`;
    const showLink =
      process.env.SHOW_RESET_LINKS === "true" ||
      process.env.NODE_ENV !== "production";
    if (!showLink) resetUrl = undefined;
    await sendEmail({
      to: parsed.data.email,
      subject: "Reset your PaisaPulse password",
      text: `Hi ${user.name},\n\nUse this link to reset your password. It expires in one hour.\n\n${base}/reset-password?token=${encodeURIComponent(token)}\n\nIf you didn’t request this, you can safely ignore it.`,
    });
    writeAudit(user.id, "auth.password_reset_requested", "user", user.id, {}, meta);
  }

  return {
    status: "success",
    message:
      "If an account exists for that email, a reset link has been prepared. It expires in one hour.",
    resetUrl,
  };
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const meta = await requestMeta();
  const limit = consumeRateLimit(
    rateLimitKey("reset", meta.ip ?? "unknown"),
    10,
    60 * 60 * 1000,
  );
  if (!limit.allowed) {
    return {
      status: "error",
      message: "Too many reset attempts. Please try again later.",
    };
  }
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      errors: zodErrors(parsed.error),
    };
  }

  const db = getDb();
  const reset = db
    .prepare(
      `SELECT id, user_id FROM password_resets
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`,
    )
    .get(hashToken(parsed.data.token), nowIso()) as
    | { id: string; user_id: string }
    | undefined;
  if (!reset) {
    return {
      status: "error",
      message: "This reset link is invalid or has expired. Request a new one.",
    };
  }

  const now = nowIso();
  const resetTransaction = db.transaction(() => {
    db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(
      hashPassword(parsed.data.password),
      now,
      reset.user_id,
    );
    db.prepare("UPDATE password_resets SET used_at = ? WHERE id = ?").run(
      now,
      reset.id,
    );
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(reset.user_id);
    db.prepare(
      "UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL",
    ).run(now, reset.user_id);
  });
  resetTransaction();
  writeAudit(reset.user_id, "auth.password_reset", "user", reset.user_id, {}, meta);
  redirect("/login?reset=1");
}

export async function onboardingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const meta = await requestMeta();
  const parsed = onboardingSchema.safeParse({
    monthlyIncome: formData.get("monthlyIncome"),
    savingsTarget: formData.get("savingsTarget"),
    salaryCreditDay: formData.get("salaryCreditDay"),
    budgetMethod: formData.get("budgetMethod"),
    bankName: formData.get("bankName") || undefined,
    bankInstitution: formData.get("bankInstitution") || undefined,
    bankLast4: formData.get("bankLast4") || undefined,
    notificationConsent: formData.get("notificationConsent") || undefined,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "A couple of details need a second look.",
      errors: zodErrors(parsed.error),
    };
  }

  const db = getDb();
  const now = nowIso();
  const update = db.transaction(() => {
    db.prepare(
      `UPDATE profiles SET
         monthly_income_paise = ?, savings_target_paise = ?,
         salary_credit_day = ?, budget_method = ?, onboarding_complete = 1,
         consented_at = COALESCE(consented_at, ?), updated_at = ?
       WHERE user_id = ?`,
    ).run(
      parsed.data.monthlyIncome,
      parsed.data.savingsTarget,
      parsed.data.salaryCreditDay,
      parsed.data.budgetMethod,
      now,
      now,
      user.id,
    );
    db.prepare(
      `INSERT INTO user_consents (user_id, consent_type, granted, version, updated_at)
       VALUES (?, 'notifications', ?, '1.0', ?)
       ON CONFLICT(user_id, consent_type) DO UPDATE SET
         granted = excluded.granted, updated_at = excluded.updated_at`,
    ).run(user.id, parsed.data.notificationConsent === "on" ? 1 : 0, now);
    if (
      parsed.data.bankName &&
      parsed.data.bankInstitution &&
      parsed.data.bankLast4
    ) {
      const existing = db
        .prepare("SELECT COUNT(*) AS count FROM bank_accounts WHERE user_id = ?")
        .get(user.id) as { count: number };
      db.prepare(
        `INSERT INTO bank_accounts (
           id, user_id, name, institution, account_type, last4, balance_paise,
           source, is_primary, is_demo, created_at, updated_at
         ) VALUES (?, ?, ?, ?, 'savings', ?, 0, 'manual', ?, 0, ?, ?)`,
      ).run(
        randomUUID(),
        user.id,
        parsed.data.bankName,
        parsed.data.bankInstitution,
        parsed.data.bankLast4,
        existing.count === 0 ? 1 : 0,
        now,
        now,
      );
    }
    db.prepare(
      "UPDATE users SET updated_at = ? WHERE id = ?",
    ).run(now, user.id);
  });
  update();

  writeAudit(user.id, "onboarding.completed", "profile", user.id, {
    incomePaise: parsed.data.monthlyIncome,
    savingsTargetPaise: parsed.data.savingsTarget,
    budgetMethod: parsed.data.budgetMethod,
  }, meta);
  createNotification(user.id, {
    type: "welcome",
    title: "Your daily budget is ready",
    body: "Your monthly plan is set. Add your first expense and watch the daily budget update in real time.",
    dedupeKey: `onboarding:${user.id}`,
  });
  redirect("/dashboard");
}
