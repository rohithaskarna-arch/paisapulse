import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  CalendarDays,
  ChevronRight,
  CircleGauge,
  PiggyBank,
  Plus,
  ReceiptText,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/finance";
import {
  formatDateIST,
  getGreeting,
  monthLabel,
  todayIST,
} from "@/lib/date";
import { formatINR, formatPercent } from "@/lib/money";
import { cn } from "@/lib/utils";
import { CircularProgress } from "@/components/ui/circular-progress";
import { ProgressBar } from "@/components/ui/progress";
import { CategoryIcon } from "@/components/ui/category-icon";
import { TransactionListItem } from "@/components/transactions/transaction-list-item";
import { MiniTrend } from "@/components/dashboard/mini-trend";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireOnboardedUser();
  const data = getDashboardData(user.id, user.profile);
  const today = todayIST();
  const month = today.slice(0, 7);
  const tone =
    data.daily.status === "over"
      ? "coral"
      : data.daily.status === "approaching"
        ? "amber"
        : "emerald";
  const statusClass =
    data.daily.status === "over"
      ? "bg-coral-500/15 text-coral-400 ring-coral-400/20"
      : data.daily.status === "approaching"
        ? "bg-amber-500/15 text-amber-400 ring-amber-400/20"
        : "bg-emerald-500/15 text-emerald-400 ring-emerald-400/20";
  const trendTotal = data.trend.reduce((sum, item) => sum + item.spentPaise, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[12px] font-semibold text-ink-400">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatDateIST(today, "EEEE, d MMMM")}
            <span className="h-1 w-1 rounded-full bg-ink-200" />
            {monthLabel(month)}
          </div>
          <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
            {getGreeting()}, {user.name.split(" ")[0]}!
          </h1>
          <p className="mt-1 text-[14px] text-ink-500">
            Here’s how your money is doing today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/transactions?add=1"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            <Plus className="h-4 w-4" />
            Add expense
          </Link>
          <Link
            href="/reports"
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            <ReceiptText className="h-4 w-4" />
            <span className="hidden sm:inline">Recap</span>
          </Link>
        </div>
      </div>

      {user.isDemo ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-amber-500/15 bg-amber-50/80 px-4 py-3 text-[12px] text-amber-700">
          <span className="inline-flex h-5 items-center rounded-md bg-amber-500/15 px-2 text-[10px] font-extrabold uppercase tracking-[0.12em]">
            Demo
          </span>
          <span className="font-semibold">You’re exploring a demo account.</span>
          <span className="text-amber-600/80">
            Every transaction is sample data. Feel free to add, edit or delete anything.
          </span>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="relative overflow-hidden rounded-[28px] mesh-dark p-5 text-cream-50 shadow-lift sm:p-7 lg:col-span-7">
          <div className="grain absolute inset-0" />
          <div className="relative flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="eyebrow text-emerald-400">Today’s spending budget</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold ring-1 ring-inset",
                    statusClass,
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {data.daily.statusLabel}
                </span>
              </div>
              <p className="mt-4 text-[40px] font-extrabold leading-none tracking-[-0.06em] sm:text-[50px]">
                {formatINR(data.budgetMath.dailyBudgetPaise, { decimals: true })}
              </p>
              <p className="mt-2 text-[12px] font-medium text-ink-300">
                per day · {data.budgetMath.methodLabel} ·{" "}
                {formatINR(data.budgetMath.monthlySpendingBudgetPaise, {
                  compact: true,
                })}{" "}
                monthly budget
              </p>

              <div className="mt-6 grid max-w-md grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.05] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink-400">
                    Spent today
                  </p>
                  <p className="tabular mt-1.5 text-[18px] font-bold">
                    {formatINR(data.todaySpentPaise)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.05] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink-400">
                    {data.daily.remainingPaise >= 0 ? "Remaining" : "Over budget"}
                  </p>
                  <p
                    className={cn(
                      "tabular mt-1.5 text-[18px] font-bold",
                      data.daily.remainingPaise < 0 ? "text-coral-400" : "text-emerald-400",
                    )}
                  >
                    {formatINR(Math.abs(data.daily.remainingPaise))}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/transactions?add=1"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-cream-50 px-3.5 text-[12px] font-bold text-ink-950 transition hover:bg-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Log a spend
                </Link>
                <span className="text-[11.5px] leading-relaxed text-ink-300">
                  {data.daily.message}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center">
              <CircularProgress value={data.daily.utilization} tone={tone} size={168}>
                <span className="text-[30px] font-extrabold tracking-[-0.05em] text-cream-50">
                  {Math.round(data.daily.utilization)}%
                </span>
                <span className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-ink-400">
                  of today
                </span>
              </CircularProgress>
              <div className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-300">
                <Sparkles className="h-3 w-3 text-emerald-400" />
                {formatINR(data.safeToSpendPaise)} safe to spend
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[28px] border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow text-ink-400">This month</p>
              <h2 className="mt-2 text-[20px] font-extrabold tracking-[-0.035em] text-ink-950">
                {formatINR(data.remainingMonthlyPaise)}
                <span className="ml-1 text-[12px] font-semibold text-ink-400">
                  left
                </span>
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-ink-950/[0.04] px-2.5 py-1 text-[10.5px] font-bold text-ink-500">
              <CalendarDays className="h-3 w-3" />
              {data.daysLeft} days left
            </span>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between text-[11.5px]">
                <span className="font-semibold text-ink-500">Monthly budget used</span>
                <span className="tabular font-bold text-ink-950">
                  {formatPercent(data.monthlyUtilization)}
                </span>
              </div>
              <ProgressBar
                value={data.monthlyUtilization}
                tone={
                  data.monthlyUtilization >= 100
                    ? "coral"
                    : data.monthlyUtilization >= 80
                      ? "amber"
                      : "emerald"
                }
              />
              <div className="mt-2 flex items-center justify-between text-[10.5px] text-ink-400">
                <span>{formatINR(data.monthSpentPaise)} spent</span>
                <span>{formatINR(data.budgetMath.monthlySpendingBudgetPaise)} budget</span>
              </div>
            </div>

            <div className="rounded-2xl bg-cream-100/80 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <PiggyBank className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold text-ink-400">Savings target</p>
                    <p className="text-[13px] font-bold text-ink-950">
                      {formatINR(data.savingsPaise)} of{" "}
                      {formatINR(user.profile.savings_target_paise)}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-emerald-700">
                  {Math.round(data.savingsProgress)}%
                </span>
              </div>
              <ProgressBar
                value={data.savingsProgress}
                tone="emerald"
                className="mt-3"
                trackClassName="bg-ink-950/[0.08]"
              />
            </div>

            {data.topCategory ? (
              <Link
                href="/analytics"
                className="flex items-center gap-3 rounded-2xl border border-ink-950/[0.06] px-3.5 py-3 transition hover:bg-ink-950/[0.02]"
              >
                <CategoryIcon
                  icon={data.topCategory.icon}
                  color={data.topCategory.color}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-semibold text-ink-400">
                    Biggest category
                  </p>
                  <p className="truncate text-[13px] font-bold text-ink-950">
                    {data.topCategory.name}
                  </p>
                </div>
                <div className="text-right">
                  <p className="tabular text-[13px] font-bold text-ink-950">
                    {formatINR(data.topCategory.amountPaise)}
                  </p>
                  <p className="text-[10px] text-ink-400">
                    {Math.round(data.topCategory.percentage)}% of spend
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-ink-300" />
              </Link>
            ) : null}
          </div>
        </section>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <MetricCard
          icon={Wallet}
          label="Monthly income"
          value={formatINR(data.monthIncomePaise)}
          note={`Salary cycle · day ${user.profile.salary_credit_day}`}
          tone="navy"
        />
        <MetricCard
          icon={ReceiptText}
          label="Spent this month"
          value={formatINR(data.monthSpentPaise)}
          note={`${data.transactionCount} transactions`}
          tone="coral"
        />
        <MetricCard
          icon={CircleGauge}
          label="Remaining budget"
          value={formatINR(data.remainingMonthlyPaise)}
          note={`${data.daysLeft} days to go`}
          tone="emerald"
        />
        <MetricCard
          icon={PiggyBank}
          label="Savings progress"
          value={`${Math.round(data.savingsProgress)}%`}
          note={`${formatINR(data.savingsPaise)} saved so far`}
          tone="violet"
        />
      </section>

      {data.budgetAlerts.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-3xl border border-amber-500/15 bg-amber-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
              <BellRing className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-bold text-ink-950">
                {data.budgetAlerts[0].budget.category_name} budget is{" "}
                {Math.round(data.budgetAlerts[0].utilization)}% used
              </p>
              <p className="mt-0.5 text-[11.5px] text-ink-500">
                A gentle heads-up, not a verdict. You still have{" "}
                {formatINR(Math.max(0, data.budgetAlerts[0].remainingPaise))} in this
                category.
              </p>
            </div>
          </div>
          <Link
            href="/budgets"
            className="inline-flex items-center gap-1 text-[11.5px] font-bold text-amber-700 hover:underline"
          >
            Review budgets <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink-950">
                Recent transactions
              </h2>
              <p className="mt-1 text-[12px] text-ink-400">
                The latest movements in your money.
              </p>
            </div>
            <Link
              href="/transactions"
              className="inline-flex items-center gap-1 text-[11.5px] font-bold text-ink-500 transition hover:text-ink-950"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 space-y-0.5">
            {data.recentTransactions.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title="No transactions yet"
                description="Add your first expense or import a bank statement. Your daily budget will update instantly."
                action={
                  <Link
                    href="/transactions?add=1"
                    className={buttonClasses({ variant: "primary", size: "sm" })}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add expense
                  </Link>
                }
              />
            ) : (
              data.recentTransactions.map((transaction) => (
                <TransactionListItem
                  key={transaction.id}
                  transaction={transaction}
                  compact
                />
              ))
            )}
          </div>
        </section>

        <div className="space-y-5 lg:col-span-5">
          <section className="relative overflow-hidden rounded-3xl border border-amber-500/15 bg-[#fff9eb] p-5 shadow-card sm:p-6">
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-amber-400/10 blur-2xl" />
            <div className="flex items-start justify-between">
              <div>
                <span className="eyebrow text-amber-600">Last night’s recap</span>
                <h2 className="mt-2 text-[19px] font-extrabold tracking-[-0.03em] text-ink-950">
                  {data.lastNight.spentPaise > 0
                    ? `${formatINR(data.lastNight.spentPaise)} spent yesterday`
                    : "A no-spend day yesterday"}
                </h2>
              </div>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                <Sparkles className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-white/70 p-2.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  Budget
                </p>
                <p className="tabular mt-1 text-[12.5px] font-bold text-ink-950">
                  {formatINR(data.lastNight.budgetPaise)}
                </p>
              </div>
              <div className="rounded-xl bg-white/70 p-2.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  Spent
                </p>
                <p className="tabular mt-1 text-[12.5px] font-bold text-ink-950">
                  {formatINR(data.lastNight.spentPaise)}
                </p>
              </div>
              <div className="rounded-xl bg-white/70 p-2.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  {data.lastNight.overBudgetPaise > 0 ? "Over" : "Saved"}
                </p>
                <p
                  className={cn(
                    "tabular mt-1 text-[12.5px] font-bold",
                    data.lastNight.overBudgetPaise > 0
                      ? "text-coral-600"
                      : "text-emerald-700",
                  )}
                >
                  {formatINR(
                    data.lastNight.overBudgetPaise > 0
                      ? data.lastNight.overBudgetPaise
                      : Math.max(0, data.lastNight.remainingPaise),
                  )}
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {data.lastNight.observations.slice(0, 2).map((observation) => (
                <p
                  key={observation}
                  className="flex items-start gap-2 text-[11.5px] leading-relaxed text-ink-600"
                >
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
                  {observation}
                </p>
              ))}
            </div>
            <Link
              href="/reports"
              className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-bold text-amber-700 hover:underline"
            >
              Read the full recap <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>

          <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-bold tracking-[-0.02em] text-ink-950">
                  Where it’s going
                </h2>
                <p className="mt-0.5 text-[11.5px] text-ink-400">
                  {monthLabel(month)} categories
                </p>
              </div>
              <Link
                href="/analytics"
                className="text-[11px] font-bold text-emerald-700 hover:underline"
              >
                See all
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {data.categoryBreakdown.slice(0, 4).map((category) => (
                <div key={category.categoryId} className="flex items-center gap-2.5">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold text-ink-600">
                    {category.name}
                  </span>
                  <span className="tabular text-[11.5px] font-bold text-ink-950">
                    {formatINR(category.amountPaise)}
                  </span>
                  <span className="w-9 text-right text-[10px] text-ink-400">
                    {Math.round(category.percentage)}%
                  </span>
                </div>
              ))}
              {data.categoryBreakdown.length === 0 ? (
                <p className="py-5 text-center text-[12px] text-ink-400">
                  Your category story starts with your first expense.
                </p>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[15px] font-bold tracking-[-0.02em] text-ink-950">
                The last seven days
              </h2>
              <p className="mt-0.5 text-[11.5px] text-ink-400">
                {formatINR(trendTotal)} spent · today is highlighted
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-ink-950/[0.04] px-2.5 py-1 text-[10.5px] font-bold text-ink-500">
              {data.trend.filter((item) => item.spentPaise === 0).length} no-spend days
            </span>
          </div>
          <div className="mt-5">
            <MiniTrend data={data.trend} />
          </div>
        </section>

        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-5">
          <h2 className="text-[15px] font-bold tracking-[-0.02em] text-ink-950">
            Budget health
          </h2>
          <p className="mt-0.5 text-[11.5px] text-ink-400">
            Small signals, before they become surprises.
          </p>
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-xl",
                  data.daily.status === "over"
                    ? "bg-coral-50 text-coral-600"
                    : data.daily.status === "approaching"
                      ? "bg-amber-50 text-amber-600"
                      : "bg-emerald-50 text-emerald-700",
                )}
              >
                {data.daily.status === "over" ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
              </span>
              <div className="flex-1">
                <p className="text-[12px] font-bold text-ink-950">
                  {data.daily.statusLabel}
                </p>
                <p className="text-[10.5px] text-ink-400">
                  Today’s daily budget
                </p>
              </div>
              <span className="text-[12px] font-bold text-ink-950">
                {formatPercent(data.daily.utilization)}
              </span>
            </div>
            <ProgressBar
              value={data.daily.utilization}
              tone={
                data.daily.status === "over"
                  ? "coral"
                  : data.daily.status === "approaching"
                    ? "amber"
                    : "emerald"
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-cream-100/80 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                  Safe today
                </p>
                <p className="tabular mt-1.5 text-[16px] font-bold text-ink-950">
                  {formatINR(data.safeToSpendPaise)}
                </p>
              </div>
              <div className="rounded-2xl bg-cream-100/80 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                  Avg. daily spend
                </p>
                <p className="tabular mt-1.5 text-[16px] font-bold text-ink-950">
                  {formatINR(
                    Math.round(
                      data.monthSpentPaise /
                        Math.max(1, Number(today.slice(8, 10))),
                    ),
                  )}
                </p>
              </div>
            </div>
            <Link
              href="/assistant"
              className="flex items-center justify-between rounded-2xl border border-ink-950/[0.06] px-3.5 py-3 transition hover:bg-ink-950/[0.02]"
            >
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-500">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-[11.5px] font-bold text-ink-950">
                    Ask about your money
                  </p>
                  <p className="text-[10px] text-ink-400">
                    Grounded in your real transactions
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-ink-300" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  note,
  tone,
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  note: string;
  tone: "navy" | "coral" | "emerald" | "violet";
}) {
  const tones = {
    navy: "bg-ink-950/[0.05] text-ink-700",
    coral: "bg-coral-50 text-coral-600",
    emerald: "bg-emerald-50 text-emerald-700",
    violet: "bg-violet-100 text-violet-500",
  };
  return (
    <div className="card-hover rounded-3xl border border-ink-950/[0.07] bg-white/80 p-4 shadow-card backdrop-blur-sm sm:p-5">
      <span
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-xl",
          tones[tone],
        )}
      >
        <Icon className="h-4 w-4" strokeWidth={1.9} />
      </span>
      <p className="mt-3 text-[10.5px] font-semibold text-ink-400">{label}</p>
      <p className="tabular mt-1 text-[19px] font-extrabold tracking-[-0.04em] text-ink-950 sm:text-[21px]">
        {value}
      </p>
      <p className="mt-0.5 truncate text-[10.5px] text-ink-400">{note}</p>
    </div>
  );
}
