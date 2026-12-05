import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  ChevronLeft,
  ChevronRight,
  CircleGauge,
  PiggyBank,
  WalletCards,
} from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import {
  getBudgetMath,
  getBudgetProgress,
  getCategories,
  getMonthlyTotals,
} from "@/lib/finance";
import {
  addMonthsISO,
  currentMonthKey,
  monthLabel,
  previousMonthKey,
} from "@/lib/date";
import { formatINR, formatPercent } from "@/lib/money";
import { ProgressBar } from "@/components/ui/progress";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  EditBudgetButton,
  NewBudgetButton,
} from "@/components/budgets/budget-dialog";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Budgets" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const requestedMonth = first(params.month);
  const month = /^\d{4}-\d{2}$/.test(requestedMonth)
    ? requestedMonth
    : currentMonthKey();
  const progress = getBudgetProgress(user.id, month);
  const categories = getCategories(user.id).filter(
    (category) => category.kind === "expense",
  );
  const totals = getMonthlyTotals(user.id, month);
  const budgetMath = getBudgetMath(user.profile);
  const budgetedTotal = progress.reduce(
    (sum, item) => sum + item.budget.amount_paise,
    0,
  );
  const alerts = progress.filter(
    (item) => item.crossedThreshold !== null && item.crossedThreshold >= 70,
  );
  const currentMonth = currentMonthKey();
  const prevMonth = previousMonthKey(month);
  const nextMonth = addMonthsISO(`${month}-01`, 1).slice(0, 7);
  const canGoNext = nextMonth <= addMonthsISO(`${currentMonth}-01`, 6).slice(0, 7);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-emerald-700">Guardrails, not guilt</p>
          <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
            Budgets
          </h1>
          <p className="mt-1 text-[14px] text-ink-500">
            Give each category a comfortable limit. PaisaPulse gives you a nudge
            before it becomes a surprise.
          </p>
        </div>
        <NewBudgetButton categories={categories} month={month} />
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-ink-950/[0.07] bg-white/70 px-3 py-2.5 shadow-sm">
        <Link
          href={`/budgets?month=${prevMonth}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-950/[0.05]"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <div className="text-center">
          <p className="text-[13px] font-bold text-ink-950">{monthLabel(month)}</p>
          <p className="text-[10px] text-ink-400">
            {month === currentMonth ? "Current month" : "Category budgets"}
          </p>
        </div>
        {canGoNext ? (
          <Link
            href={`/budgets?month=${nextMonth}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-950/[0.05]"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className="h-8 w-8" />
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="relative overflow-hidden rounded-[28px] mesh-dark p-5 text-cream-50 shadow-lift sm:p-6 lg:col-span-7">
          <div className="grain absolute inset-0" />
          <div className="relative">
            <div className="flex items-start justify-between">
              <div>
                <p className="eyebrow text-emerald-400">Overall monthly budget</p>
                <p className="mt-3 text-[34px] font-extrabold tracking-[-0.05em]">
                  {formatINR(budgetMath.monthlySpendingBudgetPaise)}
                </p>
                <p className="mt-1 text-[11.5px] text-ink-300">
                  Income {formatINR(budgetMath.monthlyIncomePaise)} − savings{" "}
                  {formatINR(budgetMath.savingsTargetPaise)}
                </p>
              </div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-emerald-400">
                <WalletCards className="h-[18px] w-[18px]" />
              </span>
            </div>
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="text-ink-300">
                  {formatINR(totals.spent)} spent
                </span>
                <span className="font-bold">
                  {formatPercent(
                    budgetMath.monthlySpendingBudgetPaise > 0
                      ? (totals.spent / budgetMath.monthlySpendingBudgetPaise) * 100
                      : 0,
                  )}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn(
                    "h-full rounded-full",
                    totals.spent > budgetMath.monthlySpendingBudgetPaise
                      ? "bg-coral-400"
                      : totals.spent > budgetMath.monthlySpendingBudgetPaise * 0.8
                        ? "bg-amber-400"
                        : "bg-emerald-400",
                  )}
                  style={{
                    width: `${Math.min(
                      100,
                      budgetMath.monthlySpendingBudgetPaise > 0
                        ? (totals.spent / budgetMath.monthlySpendingBudgetPaise) * 100
                        : 0,
                    )}%`,
                  }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[10.5px] text-ink-400">
                <span>
                  {formatINR(
                    Math.max(
                      0,
                      budgetMath.monthlySpendingBudgetPaise - totals.spent,
                    ),
                  )}{" "}
                  left
                </span>
                <span>{formatINR(budgetMath.monthlySpendingBudgetPaise)} limit</span>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/analytics"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-[10.5px] font-bold text-cream-50 transition hover:bg-white/15"
              >
                See spending <ArrowRight className="h-3 w-3" />
              </Link>
              <Link
                href="/settings"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[10.5px] font-bold text-ink-300 transition hover:bg-white/10 hover:text-white"
              >
                Adjust income <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3 lg:col-span-5 lg:grid-cols-1">
          <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-4 shadow-card sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <PiggyBank className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10.5px] font-semibold text-ink-400">
                  Category budgets
                </p>
                <p className="text-[16px] font-extrabold tracking-[-0.03em] text-ink-950">
                  {formatINR(budgetedTotal)}
                </p>
              </div>
            </div>
            <p className="mt-2 text-[10.5px] text-ink-400">
              across {progress.length} categor{progress.length === 1 ? "y" : "ies"}
            </p>
          </div>
          <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-4 shadow-card sm:p-5">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-xl",
                  alerts.length > 0
                    ? "bg-amber-50 text-amber-600"
                    : "bg-emerald-50 text-emerald-700",
                )}
              >
                <BellRing className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10.5px] font-semibold text-ink-400">
                  Active nudges
                </p>
                <p className="text-[16px] font-extrabold tracking-[-0.03em] text-ink-950">
                  {alerts.length}
                </p>
              </div>
            </div>
            <p className="mt-2 text-[10.5px] text-ink-400">
              {alerts.length > 0
                ? "A gentle heads-up, never a scolding."
                : "Everything is comfortably within range."}
            </p>
          </div>
        </div>
      </div>

      {progress.length === 0 ? (
        <EmptyState
          icon={CircleGauge}
          title="No category budgets yet"
          description="Set a comfortable limit for food, shopping, transport or anything else. You’ll get a nudge at 70%, 90% and 100%."
          action={
            <NewBudgetButton
              categories={categories}
              month={month}
              variant="emerald"
            />
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {progress.map((item) => {
            const tone =
              item.status === "over"
                ? "coral"
                : item.status === "near"
                  ? "amber"
                  : item.status === "watch"
                    ? "amber"
                    : "emerald";
            const badgeTone =
              item.status === "over"
                ? "coral"
                : item.status === "healthy"
                  ? "emerald"
                  : "amber";
            return (
              <div
                key={item.budget.id}
                className="card-hover rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CategoryIcon
                      icon={item.budget.category_icon ?? "Shapes"}
                      color={item.budget.category_color ?? "#8B95A7"}
                      size="md"
                    />
                    <div>
                      <p className="text-[13px] font-bold text-ink-950">
                        {item.budget.category_name}
                      </p>
                      <p className="mt-0.5 text-[10px] text-ink-400">
                        {formatINR(item.budget.amount_paise)} limit
                      </p>
                    </div>
                  </div>
                  <Badge tone={badgeTone}>{item.statusLabel}</Badge>
                </div>
                <div className="mt-4 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] font-semibold text-ink-400">Spent</p>
                    <p className="tabular text-[20px] font-extrabold tracking-[-0.04em] text-ink-950">
                      {formatINR(item.spentPaise)}
                    </p>
                  </div>
                  <p className="text-[10.5px] font-semibold text-ink-400">
                    {Math.round(item.utilization)}% used
                  </p>
                </div>
                <ProgressBar
                  value={item.utilization}
                  tone={tone}
                  className="mt-3"
                />
                <div className="mt-2 flex items-center justify-between text-[10px]">
                  <span
                    className={cn(
                      "font-semibold",
                      item.remainingPaise < 0 ? "text-coral-600" : "text-ink-400",
                    )}
                  >
                    {item.remainingPaise >= 0
                      ? `${formatINR(item.remainingPaise)} left`
                      : `${formatINR(Math.abs(item.remainingPaise))} over`}
                  </span>
                  <span className="text-ink-300">
                    Nudge at {item.budget.warn_threshold}%
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-ink-950/[0.05] pt-3">
                  <p className="text-[9.5px] text-ink-300">
                    {item.status === "over"
                      ? "A fresh month is always close."
                      : item.status === "watch" || item.status === "near"
                        ? "Still room to choose."
                        : "Comfortably on track."}
                  </p>
                  <EditBudgetButton
                    budget={item.budget}
                    categories={categories}
                    month={month}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-3xl border border-ink-950/[0.07] bg-white/60 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ink-950/[0.04] text-ink-600">
              <BellRing className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[12.5px] font-bold text-ink-950">
                How budget nudges work
              </p>
              <p className="mt-1 max-w-xl text-[11px] leading-relaxed text-ink-400">
                PaisaPulse checks category progress after each expense. You’ll see
                in-app alerts at your chosen thresholds — 70%, 90% and 100% by
                default. Transfers and credit-card bill payments are excluded, so
                nothing is counted twice.
              </p>
            </div>
          </div>
          <Link
            href="/notifications"
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            Notification settings
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
