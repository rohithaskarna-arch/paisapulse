import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  ChartNoAxesCombined,
  CircleDollarSign,
  Repeat2,
  Sparkles,
  TrendingDown,
  Wallet,
} from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import { getAnalyticsData } from "@/lib/finance";
import {
  addDaysISO,
  formatDateIST,
  getMonthStart,
  monthKey,
  monthLabel,
  todayIST,
} from "@/lib/date";
import { formatINR, formatPercent } from "@/lib/money";
import { CategoryDonut } from "@/components/charts/category-donut";
import { SpendingTrendChart } from "@/components/charts/spending-trend-chart";
import { IncomeExpenseChart } from "@/components/charts/income-expense-chart";
import { WeeklyBars } from "@/components/charts/weekly-bars";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const today = todayIST();
  const defaultFrom = getMonthStart(monthKey(today));
  const requestedFrom = first(params.from);
  const requestedTo = first(params.to);
  const from = validDate(requestedFrom) ? requestedFrom : defaultFrom;
  const to = validDate(requestedTo) ? requestedTo : today;
  const safeFrom = from > to ? to : from;
  const safeTo = from > to ? from : to;
  const data = getAnalyticsData(user.id, user.profile, safeFrom, safeTo);

  const presets = [
    { label: "This month", from: defaultFrom, to: today },
    { label: "Last 30 days", from: addDaysISO(today, -29), to: today },
    { label: "Last 90 days", from: addDaysISO(today, -89), to: today },
    {
      label: "This year",
      from: `${today.slice(0, 4)}-01-01`,
      to: today,
    },
  ];
  const activePreset = presets.find(
    (preset) => preset.from === safeFrom && preset.to === safeTo,
  );
  const isEmpty = data.totalSpentPaise === 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-emerald-700">The bigger picture</p>
          <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
            Analytics
          </h1>
          <p className="mt-1 text-[14px] text-ink-500">
            Patterns, not judgement. See what your money is really doing.
          </p>
        </div>
        <Link
          href="/assistant"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          <Sparkles className="h-4 w-4" />
          Ask about this
        </Link>
      </div>

      <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-3.5 shadow-card backdrop-blur-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => {
              const active =
                activePreset?.label === preset.label ||
                (!activePreset &&
                  preset.from === safeFrom &&
                  preset.to === safeTo);
              return (
                <Link
                  key={preset.label}
                  href={`/analytics?from=${preset.from}&to=${preset.to}`}
                  className={cn(
                    "inline-flex h-8 items-center rounded-lg px-3 text-[11px] font-bold transition",
                    active
                      ? "bg-ink-950 text-cream-50"
                      : "text-ink-500 hover:bg-ink-950/[0.05]",
                  )}
                >
                  {preset.label}
                </Link>
              );
            })}
          </div>
          <form action="/analytics" className="flex flex-wrap items-center gap-2">
            <CalendarRange className="h-4 w-4 text-ink-400" />
            <input
              type="date"
              name="from"
              defaultValue={safeFrom}
              aria-label="From date"
              className="h-9 rounded-lg border border-ink-950/10 bg-white px-2.5 text-[11.5px] outline-none focus:border-emerald-500/40"
            />
            <span className="text-[10px] text-ink-400">to</span>
            <input
              type="date"
              name="to"
              defaultValue={safeTo}
              aria-label="To date"
              className="h-9 rounded-lg border border-ink-950/10 bg-white px-2.5 text-[11.5px] outline-none focus:border-emerald-500/40"
            />
            <button
              type="submit"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              Apply
            </button>
          </form>
        </div>
        <p className="mt-2.5 px-1 text-[10.5px] text-ink-400">
          {formatDateIST(safeFrom)} – {formatDateIST(safeTo)} ·{" "}
          {activePreset?.label ?? "Custom range"}
        </p>
      </div>

      {isEmpty ? (
        <EmptyState
          icon={ChartNoAxesCombined}
          title="No spending in this period"
          description="Pick a different date range, or add a few transactions. Your patterns will appear here as your ledger grows."
          action={
            <Link
              href="/transactions?add=1"
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              Add a transaction
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <AnalyticsStat
              icon={Wallet}
              label="Total spent"
              value={formatINR(data.totalSpentPaise)}
              note={`${formatINR(data.totalIncomePaise || user.profile.monthly_income_paise)} income`}
              tone="navy"
            />
            <AnalyticsStat
              icon={CircleDollarSign}
              label="Average per day"
              value={formatINR(data.averageDailyPaise)}
              note={`across ${formatDateIST(safeFrom)} – ${formatDateIST(safeTo)}`}
              tone="emerald"
            />
            <AnalyticsStat
              icon={TrendingDown}
              label="Savings rate"
              value={formatPercent(data.savingsRate, 1)}
              note={`${formatINR(Math.max(0, (data.totalIncomePaise || user.profile.monthly_income_paise) - data.totalSpentPaise))} kept aside`}
              tone="violet"
            />
            <AnalyticsStat
              icon={CalendarRange}
              label="Most expensive day"
              value={
                data.mostExpensiveDay
                  ? formatDateIST(data.mostExpensiveDay.date, "d MMM")
                  : "—"
              }
              note={
                data.mostExpensiveDay
                  ? formatINR(data.mostExpensiveDay.spentPaise)
                  : "No spend recorded"
              }
              tone="coral"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-8">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                    Daily spending rhythm
                  </h2>
                  <p className="mt-1 text-[11.5px] text-ink-400">
                    {formatINR(data.totalSpentPaise)} across the period
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                  Avg {formatINR(data.averageDailyPaise)}/day
                </span>
              </div>
              <div className="mt-4">
                <SpendingTrendChart
                  data={data.dailyTrend.map((item) => ({
                    label: item.label,
                    fullLabel: formatDateIST(item.date, "d MMM yyyy"),
                    spentPaise: item.spentPaise,
                  }))}
                  height={280}
                />
              </div>
            </section>

            <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-4">
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                Category split
              </h2>
              <p className="mt-1 text-[11.5px] text-ink-400">
                Where the largest share went
              </p>
              <CategoryDonut
                data={data.categoryBreakdown}
                totalPaise={data.totalSpentPaise}
                height={220}
              />
              <div className="mt-3 space-y-2.5">
                {data.categoryBreakdown.slice(0, 5).map((category) => (
                  <div key={category.categoryId} className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink-600">
                      {category.name}
                    </span>
                    <span className="tabular text-[11px] font-bold text-ink-950">
                      {formatINR(category.amountPaise)}
                    </span>
                    <span className="w-8 text-right text-[9.5px] text-ink-400">
                      {Math.round(category.percentage)}%
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-5">
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                Week by week
              </h2>
              <p className="mt-1 text-[11.5px] text-ink-400">
                A steadier way to spot a heavy week
              </p>
              <div className="mt-4">
                <WeeklyBars data={data.weeklyTrend} height={240} />
              </div>
            </section>

            <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-7">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                    Top merchants
                  </h2>
                  <p className="mt-1 text-[11.5px] text-ink-400">
                    Your most frequent spending relationships
                  </p>
                </div>
                <Link
                  href="/subscriptions"
                  className="text-[10.5px] font-bold text-emerald-700 hover:underline"
                >
                  Recurring →
                </Link>
              </div>
              <div className="mt-4 space-y-3.5">
                {data.merchants.map((merchant, index) => (
                  <div key={merchant.merchant}>
                    <div className="flex items-center justify-between gap-3 text-[11.5px]">
                      <span className="flex min-w-0 items-center gap-2 font-semibold text-ink-700">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-ink-950/[0.04] text-[9px] font-bold text-ink-400">
                          {index + 1}
                        </span>
                        <span className="truncate">{merchant.merchant}</span>
                      </span>
                      <span className="tabular font-bold text-ink-950">
                        {formatINR(merchant.spentPaise)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-950/[0.05]">
                      <div
                        className="h-full rounded-full bg-ink-300"
                        style={{ width: `${Math.max(4, merchant.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
                {data.merchants.length === 0 ? (
                  <p className="py-8 text-center text-[12px] text-ink-400">
                    No merchants in this range.
                  </p>
                ) : null}
              </div>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-7">
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                Income vs spending
              </h2>
              <p className="mt-1 text-[11.5px] text-ink-400">
                The last six months, side by side
              </p>
              <div className="mt-4">
                <IncomeExpenseChart data={data.monthlyTrend} height={280} />
              </div>
            </section>

            <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-5">
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                A few things worth knowing
              </h2>
              <div className="mt-4 space-y-3">
                <InsightRow
                  icon={Repeat2}
                  title="Recurring commitments"
                  value={`${formatINR(data.recurringMonthlyPaise)}/mo`}
                  note={`${formatINR(data.recurringYearlyPaise)} a year in subscriptions and memberships`}
                />
                <InsightRow
                  icon={ArrowDownRight}
                  title="Largest category"
                  value={data.categoryBreakdown[0]?.name ?? "—"}
                  note={
                    data.categoryBreakdown[0]
                      ? `${formatINR(data.categoryBreakdown[0].amountPaise)} · ${Math.round(data.categoryBreakdown[0].percentage)}% of spend`
                      : "No category data"
                  }
                />
                <InsightRow
                  icon={ArrowUpRight}
                  title="Income in range"
                  value={formatINR(
                    data.totalIncomePaise || user.profile.monthly_income_paise,
                  )}
                  note={`Savings rate ${formatPercent(data.savingsRate, 1)}`}
                />
                <div className="rounded-2xl bg-ink-950 p-4 text-cream-50">
                  <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-emerald-400">
                    <Sparkles className="h-3 w-3" /> One small experiment
                  </p>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink-200">
                    {data.categoryBreakdown[0]
                      ? `Try trimming ${data.categoryBreakdown[0].name.toLowerCase()} by 10% next month. That’s about ${formatINR(Math.round(data.categoryBreakdown[0].amountPaise * 0.1))} back in your pocket — without changing much else.`
                      : "As you add more transactions, PaisaPulse will suggest one small, realistic experiment."}
                  </p>
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function AnalyticsStat({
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
  tone: "navy" | "emerald" | "violet" | "coral";
}) {
  const tones = {
    navy: "bg-ink-950/[0.05] text-ink-700",
    emerald: "bg-emerald-50 text-emerald-700",
    violet: "bg-violet-100 text-violet-500",
    coral: "bg-coral-50 text-coral-600",
  };
  return (
    <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-4 shadow-card backdrop-blur-sm sm:p-5">
      <span className={cn("inline-flex h-9 w-9 items-center justify-center rounded-xl", tones[tone])}>
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-3 text-[10.5px] font-semibold text-ink-400">{label}</p>
      <p className="tabular mt-1 text-[19px] font-extrabold tracking-[-0.04em] text-ink-950 sm:text-[21px]">
        {value}
      </p>
      <p className="mt-0.5 truncate text-[10.5px] text-ink-400">{note}</p>
    </div>
  );
}

function InsightRow({
  icon: Icon,
  title,
  value,
  note,
}: {
  icon: typeof Wallet;
  title: string;
  value: string;
  note: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-ink-950/[0.06] p-3.5">
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cream-100 text-ink-600">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[11px] font-semibold text-ink-400">{title}</p>
          <p className="tabular truncate text-[12px] font-bold text-ink-950">{value}</p>
        </div>
        <p className="mt-1 text-[10.5px] leading-relaxed text-ink-400">{note}</p>
      </div>
    </div>
  );
}
