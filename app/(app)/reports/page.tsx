import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MoonStar,
  ReceiptText,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import {
  getDailyReport,
  getTransactionsForRange,
} from "@/lib/finance";
import {
  addDaysISO,
  dayLabel,
  formatDateIST,
  formatTimeIST,
  todayIST,
} from "@/lib/date";
import { formatINR, formatPercent } from "@/lib/money";
import { CircularProgress } from "@/components/ui/circular-progress";
import { CategoryIcon } from "@/components/ui/category-icon";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { TransactionListItem } from "@/components/transactions/transaction-list-item";
import { previewNightlyAction } from "@/app/actions/notifications";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Nightly reports" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const today = todayIST();
  const requested = first(params.date);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(requested) && requested <= today
    ? requested
    : addDaysISO(today, -1);

  const report = getDailyReport(user.id, user.profile, date);
  const transactions = getTransactionsForRange(user.id, date, date).filter(
    (transaction) => transaction.type === "expense",
  );
  const previous = addDaysISO(date, -1);
  const next = addDaysISO(date, 1);
  const isToday = date === today;
  const utilization =
    report.budgetPaise > 0
      ? (report.spentPaise / report.budgetPaise) * 100
      : 0;
  const tone = report.overBudgetPaise > 0 ? "coral" : utilization >= 80 ? "amber" : "emerald";

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-amber-600">The signature ritual</p>
          <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
            Nightly reports
          </h1>
          <p className="mt-1 max-w-2xl text-[14px] text-ink-500">
            A calm, factual recap of a single day. No shame, no scores — just what
            happened and one gentle observation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/reports?date=${previous}`}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Link>
          {!isToday ? (
            <Link
              href={`/reports?date=${next}`}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
              aria-label="Next day"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : null}
          <form action={previewNightlyAction}>
            <button
              type="submit"
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              <MoonStar className="h-3.5 w-3.5" /> Generate today’s recap
            </button>
          </form>
        </div>
      </div>

      <section className="flex flex-col gap-3 rounded-3xl border border-ink-950/[0.07] bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <CalendarDays className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-bold text-ink-950">{dayLabel(date)}</p>
            <p className="text-[10.5px] text-ink-400">
              {isToday
                ? "Today · live recap"
                : date === addDaysISO(today, -1)
                  ? "Yesterday · last night’s recap"
                  : "A look back"}
            </p>
          </div>
        </div>
        <form className="flex items-center gap-2" action="/reports">
          <input
            type="date"
            name="date"
            max={today}
            defaultValue={date}
            className="h-9 rounded-xl border border-ink-950/10 bg-white px-3 text-[12px] text-ink-950 outline-none focus:border-emerald-500/50 focus:ring-4 focus:ring-emerald-500/10"
            aria-label="Choose a date"
          />
          <button
            type="submit"
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            View
          </button>
        </form>
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="relative overflow-hidden rounded-[28px] mesh-dark p-5 text-cream-50 shadow-lift sm:p-7 lg:col-span-7">
          <div className="grain absolute inset-0" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="eyebrow text-amber-400">Daily recap</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset",
                    tone === "coral"
                      ? "bg-coral-500/15 text-coral-400 ring-coral-400/20"
                      : tone === "amber"
                        ? "bg-amber-500/15 text-amber-400 ring-amber-400/20"
                        : "bg-emerald-500/15 text-emerald-400 ring-emerald-400/20",
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {report.overBudgetPaise > 0
                    ? "Over budget"
                    : utilization >= 80
                      ? "Nearly there"
                      : "Within budget"}
                </span>
              </div>
              <h2 className="mt-3 text-[24px] font-extrabold tracking-[-0.04em] sm:text-[28px]">
                {report.spentPaise > 0
                  ? `${formatINR(report.spentPaise)} spent`
                  : "A no-spend day"}
              </h2>
              <p className="mt-1 text-[12px] text-ink-300">
                {report.transactionCount} transaction
                {report.transactionCount === 1 ? "" : "s"} · daily budget{" "}
                {formatINR(report.budgetPaise)}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2">
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.05] p-3">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">
                    Spent
                  </p>
                  <p className="tabular mt-1 text-[15px] font-bold">
                    {formatINR(report.spentPaise)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.05] p-3">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">
                    {report.overBudgetPaise > 0 ? "Over" : "Kept"}
                  </p>
                  <p
                    className={cn(
                      "tabular mt-1 text-[15px] font-bold",
                      report.overBudgetPaise > 0
                        ? "text-coral-400"
                        : "text-emerald-400",
                    )}
                  >
                    {formatINR(
                      report.overBudgetPaise > 0
                        ? report.overBudgetPaise
                        : Math.max(0, report.remainingPaise),
                    )}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.05] p-3">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink-400">
                    Used
                  </p>
                  <p className="tabular mt-1 text-[15px] font-bold">
                    {formatPercent(utilization)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center">
              <CircularProgress value={utilization} tone={tone} size={148}>
                <span className="text-[26px] font-extrabold tracking-[-0.05em] text-cream-50">
                  {Math.round(utilization)}%
                </span>
                <span className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.15em] text-ink-400">
                  of budget
                </span>
              </CircularProgress>
            </div>
          </div>
        </section>

        <section className="rounded-[28px] border border-amber-500/15 bg-[#fff9eb] p-5 shadow-card sm:p-6 lg:col-span-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <p className="eyebrow text-amber-600">What stood out</p>
              <h2 className="mt-2 text-[17px] font-extrabold tracking-[-0.03em] text-ink-950">
                Observations
              </h2>
            </div>
          </div>
          <div className="mt-4 space-y-2.5">
            {report.observations.map((observation) => (
              <p
                key={observation}
                className="flex items-start gap-2 text-[11.5px] leading-relaxed text-ink-600"
              >
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
                {observation}
              </p>
            ))}
          </div>
          <p className="mt-4 border-t border-amber-500/15 pt-3 text-[11px] font-medium leading-relaxed text-ink-500">
            {report.closingLine}
          </p>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                Where the money went
              </h2>
              <p className="mt-0.5 text-[11.5px] text-ink-400">
                {report.breakdown.length} categor
                {report.breakdown.length === 1 ? "y" : "ies"} on{" "}
                {formatDateIST(date, "d MMM")}
              </p>
            </div>
            <Link
              href={`/analytics?from=${date}&to=${date}`}
              className="text-[11px] font-bold text-emerald-700 hover:underline"
            >
              Open analytics
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {report.breakdown.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title="No spending on this day"
                description="A no-spend day is still part of the story. Your budget stayed exactly where it was."
              />
            ) : (
              report.breakdown.map((category) => (
                <div key={category.categoryId} className="flex items-center gap-3">
                  <CategoryIcon
                    icon={category.icon}
                    color={category.color}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12px] font-semibold text-ink-700">
                        {category.name}
                      </span>
                      <span className="tabular text-[12px] font-bold text-ink-950">
                        {formatINR(category.amountPaise)}
                      </span>
                    </div>
                    <ProgressBar
                      value={category.percentage}
                      tone="emerald"
                      className="mt-1.5 h-1.5"
                      trackClassName="bg-ink-950/[0.06]"
                    />
                  </div>
                  <span className="w-9 text-right text-[10px] text-ink-400">
                    {Math.round(category.percentage)}%
                  </span>
                </div>
              ))
            )}
          </div>

          {report.biggestExpense ? (
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-cream-100/80 p-3.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white text-ink-600">
                {report.overBudgetPaise > 0 ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold text-ink-400">
                  Biggest expense
                </p>
                <p className="truncate text-[12.5px] font-bold text-ink-950">
                  {report.biggestExpense.merchant}
                </p>
              </div>
              <p className="tabular text-[12.5px] font-bold text-ink-950">
                {formatINR(report.biggestExpense.amount_paise)}
              </p>
            </div>
          ) : null}
        </section>

        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                The day’s ledger
              </h2>
              <p className="mt-0.5 text-[11.5px] text-ink-400">
                Every expense, in order.
              </p>
            </div>
            <Link
              href={`/transactions?from=${date}&to=${date}`}
              className="text-[11px] font-bold text-ink-500 hover:text-ink-950"
            >
              View all
            </Link>
          </div>
          <div className="mt-3 space-y-0.5">
            {transactions.length === 0 ? (
              <p className="py-8 text-center text-[12px] text-ink-400">
                No expenses recorded on this day.
              </p>
            ) : (
              transactions.map((transaction) => (
                <TransactionListItem
                  key={transaction.id}
                  transaction={transaction}
                  compact
                />
              ))
            )}
          </div>
          {transactions.length > 0 ? (
            <p className="mt-3 border-t border-ink-950/[0.06] pt-3 text-[10px] text-ink-400">
              Last transaction at{" "}
              {formatTimeIST(transactions[0].occurred_at)} IST.
            </p>
          ) : null}
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-950/[0.06] bg-white/50 p-4 text-[11px] text-ink-400">
        <p>
          Recaps use only expenses. Transfers, credit-card bill payments and
          investments are excluded so nothing is counted twice.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 font-bold text-ink-500 hover:text-ink-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to overview
        </Link>
      </div>
    </div>
  );
}
