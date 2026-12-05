import "server-only";

import { NextResponse } from "next/server";

export function requestIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const host = request.headers.get("host");
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export function rejectCrossOrigin(request: Request): NextResponse | null {
  if (sameOrigin(request)) return null;
  return NextResponse.json(
    { error: "Cross-origin request rejected." },
    { status: 403 },
  );
}

export function jsonError(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}
