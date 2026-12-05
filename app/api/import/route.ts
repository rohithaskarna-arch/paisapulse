import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { requestMeta, writeAudit } from "@/lib/audit";
import { importTransactionsCsv } from "@/lib/csv";
import { consumeRateLimit } from "@/lib/rate-limit";
import { jsonError, rejectCrossOrigin } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;
  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to import a statement.", 401);
  if (!user.profile.onboarding_complete) {
    return jsonError("Complete onboarding first.", 403);
  }
  const limit = consumeRateLimit(`import:${user.id}`, 20, 60 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError("Too many imports this hour. Please try again later.", 429);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Send a CSV file.", 400);
  }
  const file = formData.get("file");
  if (!(file instanceof File)) return jsonError("Choose a CSV file.", 400);
  if (file.size > 5_000_000) return jsonError("Files must be under 5 MB.", 400);
  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith(".csv") && !lowerName.endsWith(".txt")) {
    return jsonError("Only CSV or TXT files are supported.", 400);
  }
  const accountId = String(formData.get("accountId") ?? "") || undefined;
  let text: string;
  try {
    text = await file.text();
  } catch {
    return jsonError("The file could not be read. Try exporting it again.", 400);
  }

  try {
    const result = importTransactionsCsv(user.id, text, accountId);
    writeAudit(user.id, "transactions.csv_imported", "transaction", null, {
      fileName: file.name,
      imported: result.imported,
      duplicates: result.duplicates,
      skipped: result.skipped,
    }, await requestMeta());
    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    revalidatePath("/budgets");
    return NextResponse.json(result);
  } catch (error) {
    console.error("csv_import_failed", error);
    return jsonError(
      "We couldn’t import this file. Check the column headers and try again.",
      500,
    );
  }
}
