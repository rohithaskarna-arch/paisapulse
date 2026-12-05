import { NextResponse } from "next/server";
import { createSession, SESSION_COOKIE } from "@/lib/auth";
import { requestMeta } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { consumeRateLimit } from "@/lib/rate-limit";
import { rejectCrossOrigin, requestIp } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const limit = consumeRateLimit(`demo-login:${requestIp(request)}`, 20, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.redirect(new URL("/login?demo=limited", request.url), 303);
  }

  const demo = getDb()
    .prepare("SELECT id, is_demo FROM users WHERE email = ? LIMIT 1")
    .get("demo@paisapulse.in") as { id: string; is_demo: number } | undefined;
  if (!demo) {
    return NextResponse.redirect(new URL("/login?demo=unavailable", request.url), 303);
  }

  const meta = await requestMeta();
  const session = createSession(demo.id, meta);
  const response = NextResponse.redirect(new URL("/dashboard?demo=1", request.url), 303);
  response.cookies.set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  return response;
}
