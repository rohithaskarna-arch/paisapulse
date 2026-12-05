import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  FileUp,
  Filter,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import {
  getBankAccounts,
  getCategories,
  getMerchantSuggestions,
  getTransactionPage,
} from "@/lib/finance";
import { buttonClasses } from "@/components/ui/button";
import { TransactionsTable } from "@/components/transactions/transactions-table";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Transactions" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const query = first(params.q);
  const categoryId = first(params.category);
  const type = first(params.type);
  const from = first(params.from);
  const to = first(params.to);
  const page = Math.max(1, Number(first(params.page)) || 1);
  const addOpen = first(params.add) === "1";

  const categories = getCategories(user.id);
  const accounts = getBankAccounts(user.id);
  const merchants = getMerchantSuggestions(user.id, 12);
  const result = getTransactionPage(user.id, {
    query,
    categoryId,
    type,
    from,
    to,
    page,
    pageSize: 20,
  });

  const filterParams = new URLSearchParams();
  if (query) filterParams.set("q", query);
  if (categoryId) filterParams.set("category", categoryId);
  if (type) filterParams.set("type", type);
  if (from) filterParams.set("from", from);
  if (to) filterParams.set("to", to);
  const hasFilters = Array.from(filterParams.keys()).length > 0;
  const expenseTotal = result.transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.amount_paise, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-emerald-700">Your ledger</p>
          <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
            Transactions
          </h1>
          <p className="mt-1 text-[14px] text-ink-500">
            Every expense, refund, transfer and SIP — in one honest place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/transactions/import"
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            <FileUp className="h-4 w-4" />
            Import CSV
          </Link>
          <a
            href="/api/account/export"
            className={buttonClasses({ variant: "secondary", size: "md" })}
            title="Download all your data"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export</span>
          </a>
          <Link
            href="/transactions?add=1"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            <Plus className="h-4 w-4" />
            Add transaction
          </Link>
        </div>
      </div>

      {first(params.deleted) === "1" ? (
        <Flash tone="emerald" text="Transaction deleted. Your totals have been recalculated." />
      ) : null}
      {first(params.recategorized) === "1" ? (
        <Flash
          tone="emerald"
          text="Category updated. PaisaPulse will remember this merchant next time."
        />
      ) : null}

      <form
        action="/transactions"
        className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-3.5 shadow-card backdrop-blur-sm sm:p-4"
      >
        <div className="grid gap-2.5 lg:grid-cols-[1fr_180px_160px_150px_150px_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              name="q"
              defaultValue={query}
              placeholder="Search merchant or note…"
              className="h-11 w-full rounded-xl border border-ink-950/10 bg-white pl-10 pr-3 text-[13px] outline-none transition placeholder:text-ink-400 focus:border-emerald-500/40 focus:ring-4 focus:ring-emerald-500/10"
            />
          </div>
          <select
            name="category"
            defaultValue={categoryId}
            className="h-11 rounded-xl border border-ink-950/10 bg-white px-3 text-[12.5px] outline-none focus:border-emerald-500/40"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <select
            name="type"
            defaultValue={type}
            className="h-11 rounded-xl border border-ink-950/10 bg-white px-3 text-[12.5px] outline-none focus:border-emerald-500/40"
          >
            <option value="">All types</option>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
            <option value="transfer">Transfer</option>
            <option value="investment">Investment</option>
            <option value="refund">Refund</option>
          </select>
          <input
            type="date"
            name="from"
            defaultValue={from}
            aria-label="From date"
            className="h-11 rounded-xl border border-ink-950/10 bg-white px-3 text-[12px] outline-none focus:border-emerald-500/40"
          />
          <input
            type="date"
            name="to"
            defaultValue={to}
            aria-label="To date"
            className="h-11 rounded-xl border border-ink-950/10 bg-white px-3 text-[12px] outline-none focus:border-emerald-500/40"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className={buttonClasses({ variant: "primary", size: "md", className: "flex-1 lg:flex-none" })}
            >
              <Filter className="h-3.5 w-3.5" />
              Filter
            </button>
            {hasFilters ? (
              <Link
                href="/transactions"
                className={buttonClasses({ variant: "secondary", size: "icon" })}
                aria-label="Clear filters"
              >
                <X className="h-4 w-4" />
              </Link>
            ) : null}
          </div>
        </div>
        {hasFilters ? (
          <p className="mt-2.5 flex items-center gap-1.5 px-1 text-[10.5px] text-ink-400">
            <SlidersHorizontal className="h-3 w-3" />
            Filters active. {formatINR(expenseTotal)} of expenses on this page.
          </p>
        ) : null}
      </form>

      <TransactionsTable
        transactions={result.transactions}
        categories={categories}
        accounts={accounts}
        merchants={merchants}
        initialOpen={addOpen}
        total={result.total}
        page={result.page}
        totalPages={result.totalPages}
        baseQuery={filterParams.toString()}
      />
    </div>
  );
}

function Flash({ text, tone }: { text: string; tone: "emerald" | "coral" }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-2xl border px-4 py-3 text-[12px] font-medium",
        tone === "emerald"
          ? "border-emerald-500/15 bg-emerald-50 text-emerald-700"
          : "border-coral-500/15 bg-coral-50 text-coral-600",
      )}
    >
      <CheckCircle2 className="h-4 w-4" />
      {text}
    </div>
  );
}
