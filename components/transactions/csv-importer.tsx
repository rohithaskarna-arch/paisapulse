"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  FileUp,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import type { BankAccountRow } from "@/lib/types";

interface ImportResult {
  imported: number;
  duplicates: number;
  skipped: number;
  totalRows: number;
  errors: string[];
  detectedColumns: string[];
  touchedCategories: string[];
}

export function CsvImporter({ accounts }: { accounts: BankAccountRow[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  function chooseFile(next: File | null) {
    setError(null);
    setResult(null);
    if (!next) {
      setFile(null);
      return;
    }
    if (next.size > 5_000_000) {
      setError("That file is larger than 5 MB. Try a smaller statement.");
      return;
    }
    setFile(next);
  }

  async function upload() {
    if (!file) {
      setError("Choose a CSV file first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.set("file", file);
      if (accountId) formData.set("accountId", accountId);
      const response = await fetch("/api/import", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json()) as ImportResult & { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "The import could not be completed.");
        return;
      }
      setResult(payload);
      router.refresh();
    } catch {
      setError("The upload failed. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-6 shadow-card sm:p-8">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-[22px] font-extrabold tracking-[-0.04em] text-ink-950">
          Import complete
        </h2>
        <p className="mt-1 text-[13px] text-ink-500">
          Your dashboard, daily budget and analytics have been recalculated.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <ResultStat label="Imported" value={result.imported} tone="emerald" />
          <ResultStat label="Duplicates skipped" value={result.duplicates} tone="neutral" />
          <ResultStat label="Rows skipped" value={result.skipped} tone="amber" />
          <ResultStat label="Rows read" value={result.totalRows} tone="neutral" />
        </div>
        {result.detectedColumns.length > 0 ? (
          <p className="mt-4 text-[11px] text-ink-400">
            Detected columns: {result.detectedColumns.join(", ")}
          </p>
        ) : null}
        {result.errors.length > 0 ? (
          <div className="mt-5 rounded-2xl border border-amber-500/15 bg-amber-50 p-4">
            <p className="flex items-center gap-2 text-[12px] font-bold text-amber-700">
              <AlertTriangle className="h-4 w-4" /> A few notes
            </p>
            <ul className="mt-2 space-y-1 text-[11.5px] leading-relaxed text-amber-700/80">
              {result.errors.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/transactions"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            View transactions
          </Link>
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setFile(null);
            }}
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            Import another file
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold tracking-[-0.02em] text-ink-950">
            Upload a bank statement
          </h2>
          <p className="mt-1 text-[12px] text-ink-400">
            CSV or TXT · up to 3,000 rows · 5 MB
          </p>
        </div>
        <a
          href="/paisapulse-import-template.csv"
          download
          className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-emerald-700 hover:underline"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          Template
        </a>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          chooseFile(event.dataTransfer.files?.[0] ?? null);
        }}
        className={`mt-5 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed px-5 py-10 text-center transition ${
          dragging
            ? "border-emerald-500 bg-emerald-50/60"
            : "border-ink-950/10 bg-cream-100/50"
        }`}
      >
        {file ? (
          <>
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <FileUp className="h-5 w-5" />
            </span>
            <p className="mt-3 max-w-full truncate text-[13.5px] font-bold text-ink-950">
              {file.name}
            </p>
            <p className="mt-1 text-[11px] text-ink-400">
              {(file.size / 1024).toFixed(1)} KB
            </p>
            <button
              type="button"
              onClick={() => chooseFile(null)}
              className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-ink-500 hover:text-coral-600"
            >
              <X className="h-3 w-3" /> Choose another file
            </button>
          </>
        ) : (
          <>
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-ink-500 shadow-sm">
              <UploadCloud className="h-5 w-5" />
            </span>
            <p className="mt-3 text-[13.5px] font-bold text-ink-950">
              Drop your statement here
            </p>
            <p className="mt-1 text-[11.5px] text-ink-400">
              or choose a file from your device
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={buttonClasses({
                variant: "secondary",
                size: "sm",
                className: "mt-4",
              })}
            >
              Choose CSV
            </button>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          className="hidden"
          onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
        />
      </div>

      <div className="mt-5">
        <label
          htmlFor="import-account"
          className="mb-2 block text-[12px] font-semibold text-ink-700"
        >
          Which account is this from?
        </label>
        <select
          id="import-account"
          value={accountId}
          onChange={(event) => setAccountId(event.target.value)}
          className="h-11 w-full rounded-xl border border-ink-950/10 bg-white px-3 text-[13px] outline-none focus:border-emerald-500/40 focus:ring-4 focus:ring-emerald-500/10"
        >
          <option value="">No specific account</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name} · {account.institution}
              {account.last4 ? ` ····${account.last4}` : ""}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[10.5px] text-ink-400">
          Used to improve duplicate detection. PaisaPulse never asks for a full
          account number.
        </p>
      </div>

      {error ? (
        <div className="mt-4 flex items-start gap-2 rounded-2xl border border-coral-500/15 bg-coral-50 px-4 py-3 text-[12px] text-coral-600">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[10.5px] leading-relaxed text-ink-400">
          Rows are deduplicated with a one-way fingerprint. Importing the same
          statement twice is safe.
        </p>
        <button
          type="button"
          onClick={upload}
          disabled={loading || !file}
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Importing…
            </>
          ) : (
            <>
              <FileUp className="h-4 w-4" /> Import transactions
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function ResultStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "emerald" | "amber" | "neutral";
}) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    neutral: "bg-cream-100 text-ink-600",
  };
  return (
    <div className={`rounded-2xl p-3.5 ${tones[tone]}`}>
      <p className="text-[20px] font-extrabold tracking-[-0.04em]">{value}</p>
      <p className="mt-0.5 text-[10px] font-semibold opacity-70">{label}</p>
    </div>
  );
}
