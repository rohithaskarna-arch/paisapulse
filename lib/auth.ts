import "server-only";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { hashToken, randomToken } from "@/lib/password";
import { nowIso } from "@/lib/date";
import type {
  PreferencesRow,
  ProfileRow,
  SessionUser,
  UserRow,
} from "@/lib/types";
import type { RequestMeta } from "@/lib/audit";

export const SESSION_COOKIE = "pp_session";
const SESSION_TTL_DAYS = 30;

export interface SessionRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  created_at: string;
  last_seen_at: string;
  user_agent: string | null;
  ip: string | null;
}

export function createSession(
  userId: string,
  meta: RequestMeta,
): { token: string; expiresAt: string } {
  const token = randomToken(32);
  const db = getDb();
  const id = randomUUID();
  const createdAt = nowIso();
  const expires = new Date(
    Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
  );
  const expiresAt = expires.toISOString();

  db.prepare(
    `INSERT INTO sessions (
       id, user_id, token_hash, expires_at, created_at, last_seen_at, user_agent, ip
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    userId,
    hashToken(token),
    expiresAt,
    createdAt,
    createdAt,
    meta.userAgent,
    meta.ip,
  );
  db.prepare("UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?").run(
    createdAt,
    createdAt,
    userId,
  );
  db.prepare(
    "DELETE FROM sessions WHERE user_id = ? AND expires_at < ?",
  ).run(userId, createdAt);

  return { token, expiresAt };
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = getDb();
  const tokenHash = hashToken(token);
  const row = db
    .prepare(
      `SELECT
         s.id AS session_id, s.expires_at, s.last_seen_at,
         u.id, u.email, u.name, u.is_demo, u.created_at,
         p.monthly_income_paise, p.savings_target_paise, p.salary_credit_day,
         p.budget_method, p.onboarding_complete, p.timezone, p.currency,
         p.consented_at, p.updated_at AS profile_updated_at,
         pref.morning_budget_enabled, pref.morning_time,
         pref.nightly_report_enabled, pref.nightly_time,
         pref.weekly_report_enabled, pref.monthly_report_enabled,
         pref.budget_alerts_enabled, pref.email_enabled, pref.push_enabled,
         pref.quiet_hours_start, pref.quiet_hours_end,
         pref.updated_at AS preferences_updated_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN profiles p ON p.user_id = u.id
       JOIN user_preferences pref ON pref.user_id = u.id
       WHERE s.token_hash = ? AND s.expires_at > ?
       LIMIT 1`,
    )
    .get(tokenHash, nowIso()) as
    | (UserRow & {
        session_id: string;
        expires_at: string;
        last_seen_at: string;
        monthly_income_paise: number;
        savings_target_paise: number;
        salary_credit_day: number;
        budget_method: ProfileRow["budget_method"];
        onboarding_complete: number;
        timezone: string;
        currency: string;
        consented_at: string | null;
        profile_updated_at: string;
        morning_budget_enabled: number;
        morning_time: string;
        nightly_report_enabled: number;
        nightly_time: string;
        weekly_report_enabled: number;
        monthly_report_enabled: number;
        budget_alerts_enabled: number;
        email_enabled: number;
        push_enabled: number;
        quiet_hours_start: string;
        quiet_hours_end: string;
        preferences_updated_at: string;
      })
    | undefined;

  if (!row) {
    if (store.get(SESSION_COOKIE)) await clearSessionCookie();
    return null;
  }

  const lastSeen = new Date(row.last_seen_at).getTime();
  if (Date.now() - lastSeen > 60 * 60 * 1000) {
    db.prepare("UPDATE sessions SET last_seen_at = ? WHERE id = ?").run(
      nowIso(),
      row.session_id,
    );
  }

  const profile: ProfileRow = {
    user_id: row.id,
    monthly_income_paise: row.monthly_income_paise,
    savings_target_paise: row.savings_target_paise,
    salary_credit_day: row.salary_credit_day,
    budget_method: row.budget_method,
    onboarding_complete: row.onboarding_complete,
    timezone: row.timezone,
    currency: row.currency,
    consented_at: row.consented_at,
    updated_at: row.profile_updated_at,
  };

  const preferences: PreferencesRow = {
    user_id: row.id,
    morning_budget_enabled: row.morning_budget_enabled,
    morning_time: row.morning_time,
    nightly_report_enabled: row.nightly_report_enabled,
    nightly_time: row.nightly_time,
    weekly_report_enabled: row.weekly_report_enabled,
    monthly_report_enabled: row.monthly_report_enabled,
    budget_alerts_enabled: row.budget_alerts_enabled,
    email_enabled: row.email_enabled,
    push_enabled: row.push_enabled,
    quiet_hours_start: row.quiet_hours_start,
    quiet_hours_end: row.quiet_hours_end,
    updated_at: row.preferences_updated_at,
  };

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    isDemo: row.is_demo === 1,
    createdAt: row.created_at,
    profile,
    preferences,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireOnboardedUser(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.profile.onboarding_complete) redirect("/onboarding");
  return user;
}

export async function redirectIfAuthenticated(): Promise<void> {
  const user = await getSessionUser();
  if (user) {
    redirect(user.profile.onboarding_complete ? "/dashboard" : "/onboarding");
  }
}

export async function destroyCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    getDb()
      .prepare("DELETE FROM sessions WHERE token_hash = ?")
      .run(hashToken(token));
  }
  await clearSessionCookie();
}

export async function revokeOtherSessions(userId: string): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return;
  getDb()
    .prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?")
    .run(userId, hashToken(token));
}

export async function getCurrentSessionId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = getDb()
    .prepare("SELECT id FROM sessions WHERE token_hash = ? AND expires_at > ?")
    .get(hashToken(token), nowIso()) as { id: string } | undefined;
  return row?.id ?? null;
}

export function getActiveSessions(userId: string): SessionRow[] {
  return getDb()
    .prepare(
      `SELECT id, user_id, token_hash, expires_at, created_at, last_seen_at, user_agent, ip
       FROM sessions
       WHERE user_id = ? AND expires_at > ?
       ORDER BY last_seen_at DESC`,
    )
    .all(userId, nowIso()) as SessionRow[];
}
