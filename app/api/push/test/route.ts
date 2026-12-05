import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { countPushSubscriptions, getPushConfig, sendPushToUser } from "@/lib/push";
import { jsonError, rejectCrossOrigin } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const user = await getSessionUser();
  if (!user) return jsonError("Sign in to send a test notification.", 401);
  if (!getPushConfig().configured) {
    return jsonError("Web Push is not configured on this deployment.", 503);
  }
  if (countPushSubscriptions(user.id) === 0) {
    return jsonError("Enable browser notifications first.", 400);
  }

  const result = await sendPushToUser(user.id, {
    title: "PaisaPulse test notification",
    body: "Browser push is working. Your nightly recap and budget alerts can arrive here.",
    url: "/notifications",
    tag: "paisapulse-test",
  });

  if (result.sent === 0) {
    return jsonError(
      "The test notification could not be delivered. Try re-enabling notifications.",
      502,
    );
  }
  return NextResponse.json({ ok: true, sent: result.sent });
}
