import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { requestMeta, writeAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { nowIso } from "@/lib/date";
import { consumeRateLimit } from "@/lib/rate-limit";
import { jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to export your data.", 401);
  const limit = consumeRateLimit(`export:${user.id}`, 5, 60 * 60 * 1000);
  if (!limit.allowed) return jsonError("Too many exports this hour.", 429);

  const db = getDb();
  const transactions = db
    .prepare("SELECT * FROM transactions WHERE user_id = ? AND deleted_at IS NULL ORDER BY occurred_at DESC")
    .all(user.id);
  const categories = db
    .prepare("SELECT * FROM categories WHERE user_id IS NULL OR user_id = ? ORDER BY sort_order")
    .all(user.id);
  const accounts = db
    .prepare("SELECT * FROM bank_accounts WHERE user_id = ? ORDER BY created_at")
    .all(user.id);
  const budgets = db
    .prepare("SELECT * FROM budgets WHERE user_id = ? ORDER BY month DESC")
    .all(user.id);
  const subscriptions = db
    .prepare("SELECT * FROM subscriptions WHERE user_id = ? ORDER BY status")
    .all(user.id);
  const notifications = db
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC")
    .all(user.id);
  const consents = db
    .prepare("SELECT * FROM user_consents WHERE user_id = ?")
    .all(user.id);
  const dailySummaries = db
    .prepare("SELECT * FROM daily_summaries WHERE user_id = ? ORDER BY date DESC")
    .all(user.id);
  const monthlySummaries = db
    .prepare("SELECT * FROM monthly_summaries WHERE user_id = ? ORDER BY month DESC")
    .all(user.id);

  writeAudit(user.id, "account.exported", "user", user.id, {}, await requestMeta());
  const payload = {
    exportVersion: "1.0",
    generatedAt: nowIso(),
    notice:
      "PaisaPulse data export. Monetary values are integer paise (INR × 100). Passwords and session tokens are never included.",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      isDemo: user.isDemo,
    },
    profile: user.profile,
    preferences: user.preferences,
    accounts,
    categories,
    transactions,
    budgets,
    subscriptions,
    notifications,
    consents,
    dailySummaries,
    monthlySummaries,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="paisapulse-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
