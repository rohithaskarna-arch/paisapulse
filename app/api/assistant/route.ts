import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { answerQuestion, saveAssistantMessage } from "@/lib/assistant";
import { consumeRateLimit } from "@/lib/rate-limit";
import { jsonError, rejectCrossOrigin } from "@/lib/http";
import { assistantQuestionSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;
  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to continue.", 401);
  if (!user.profile.onboarding_complete) {
    return jsonError("Complete onboarding first.", 403);
  }

  const limit = consumeRateLimit(`assistant:${user.id}`, 60, 60 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError(
      `You’ve asked a lot of questions this hour. Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minutes.`,
      429,
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Send a valid question.", 400);
  }
  const parsed = assistantQuestionSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Ask a question.", 400);
  }

  try {
    const result = await answerQuestion(user.id, user.profile, parsed.data.question);
    saveAssistantMessage(user.id, "user", parsed.data.question);
    saveAssistantMessage(user.id, "assistant", result.answer);
    return NextResponse.json(result);
  } catch (error) {
    console.error("assistant_failed", error);
    return jsonError(
      "The assistant couldn’t read your data just now. No numbers were changed. Please try again.",
      500,
    );
  }
}
