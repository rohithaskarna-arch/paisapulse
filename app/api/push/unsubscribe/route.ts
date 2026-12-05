import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { removePushSubscription } from "@/lib/push";
import { jsonError, rejectCrossOrigin } from "@/lib/http";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ endpoint: z.string().url().max(2048) });

export async function POST(request: Request) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const user = await getSessionUser();
  if (!user) return jsonError("Sign in to manage push notifications.", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request payload.");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid request payload.");

  removePushSubscription(user.id, parsed.data.endpoint);
  writeAudit(user.id, "push.unsubscribed", "push_subscription", null, {});
  return NextResponse.json({ ok: true });
}
