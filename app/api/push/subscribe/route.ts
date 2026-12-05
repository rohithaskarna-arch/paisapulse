import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { savePushSubscription } from "@/lib/push";
import { jsonError, rejectCrossOrigin } from "@/lib/http";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(1).max(512),
    auth: z.string().min(1).max(512),
  }),
});

export async function POST(request: Request) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const user = await getSessionUser();
  if (!user) return jsonError("Sign in to enable push notifications.", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid subscription payload.");
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid subscription payload.");

  savePushSubscription(user.id, {
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
  });
  writeAudit(user.id, "push.subscribed", "push_subscription", null, {});
  return NextResponse.json({ ok: true });
}
