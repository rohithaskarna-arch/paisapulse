import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import { getBankAccounts } from "@/lib/finance";
import { CsvImporter } from "@/components/transactions/csv-importer";

export const metadata: Metadata = { title: "Import statement" };
export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const user = await requireOnboardedUser();
  const accounts = getBankAccounts(user.id);
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link
        href="/transactions"
        className="inline-flex items-center gap-1.5 text-[12px] font-bold text-ink-500 transition hover:text-ink-950"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to transactions
      </Link>
      <div>
        <p className="eyebrow text-emerald-700">Bring your history</p>
        <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
          Import a bank statement
        </h1>
        <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-ink-500">
          Download a CSV from your bank, then drop it here. PaisaPulse reads the
          columns, categorises each spend, and skips duplicates automatically.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-ink-950/[0.07] bg-white/70 p-4">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[12px] font-bold text-ink-950">Private by design</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
              The file is processed on the server. No banking password, UPI PIN or
              OTP is ever requested or stored.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-ink-950/[0.07] bg-white/70 p-4">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-500">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[12px] font-bold text-ink-950">Learns as you correct</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
              When you change a merchant’s category, future imports remember your
              correction.
            </p>
          </div>
        </div>
      </div>

      <CsvImporter accounts={accounts} />

      <div className="rounded-2xl bg-ink-950/[0.035] p-4 text-[11.5px] leading-relaxed text-ink-500">
        <p className="font-bold text-ink-700">Supported headers</p>
        <p className="mt-1">
          Date, Description/Narration, Amount — or separate Debit and Credit
          columns. Optional: Type, Category, Payment Method, Notes, Time,
          Transaction ID. Dates can be DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD or DD
          MMM YYYY.
        </p>
      </div>
    </div>
  );
}
