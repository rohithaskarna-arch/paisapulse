import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { nowIso } from "@/lib/date";
import {
  generateMonthlyReport,
  generateMorningBudget,
  generateNightlyReport,
  generateWeeklyReport,
} from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ReportType = "morning" | "nightly" | "weekly" | "monthly";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(request.url);
  const type = (url.searchParams.get("type") ?? "nightly") as ReportType;
  if (!["morning", "nightly", "weekly", "monthly"].includes(type)) {
    return NextResponse.json({ error: "Unknown report type" }, { status: 400 });
  }

  const users = getDb()
    .prepare(
      `SELECT u.id
       FROM users u
       JOIN profiles p ON p.user_id = u.id
       JOIN user_preferences pref ON pref.user_id = u.id
       WHERE p.onboarding_complete = 1
         AND (
           (? = 'morning' AND pref.morning_budget_enabled = 1) OR
           (? = 'nightly' AND pref.nightly_report_enabled = 1) OR
           (? = 'weekly' AND pref.weekly_report_enabled = 1) OR
           (? = 'monthly' AND pref.monthly_report_enabled = 1)
         )`,
    )
    .all(type, type, type, type) as Array<{ id: string }>;

  let created = 0;
  const failures: string[] = [];
  for (const user of users) {
    try {
      let result: { created: boolean };
      if (type === "morning") result = await generateMorningBudget(user.id);
      else if (type === "nightly") result = await generateNightlyReport(user.id);
      else if (type === "weekly") result = await generateWeeklyReport(user.id);
      else result = await generateMonthlyReport(user.id);
      if (result.created) created += 1;
    } catch (error) {
      failures.push(user.id);
      console.error("scheduled_notification_failed", user.id, error);
    }
  }

  getDb()
    .prepare(
      `INSERT INTO audit_logs (
         id, user_id, action, entity_type, entity_id, metadata, ip, user_agent, created_at
       ) VALUES (?, NULL, 'cron.notifications', 'system', ?, ?, NULL, NULL, ?)`,
    )
    .run(
      crypto.randomUUID(),
      type,
      JSON.stringify({ users: users.length, created, failures: failures.length }),
      nowIso(),
    );

  return NextResponse.json({
    ok: true,
    type,
    users: users.length,
    created,
    failures: failures.length,
  });
}
