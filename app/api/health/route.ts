import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const users = db.prepare("SELECT COUNT(*) AS count FROM users").get() as {
      count: number;
    };
    const transactions = db
      .prepare("SELECT COUNT(*) AS count FROM transactions WHERE deleted_at IS NULL")
      .get() as { count: number };
    return NextResponse.json({
      ok: true,
      database: "connected",
      users: users.count,
      transactions: transactions.count,
      demoAvailable: db
        .prepare("SELECT 1 AS ok FROM users WHERE email = 'demo@paisapulse.in'")
        .get()
        ? true
        : false,
      time: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Health check failed" },
      { status: 503 },
    );
  }
}
