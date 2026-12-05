import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  RefreshCw,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import {
  getSubscriptionSummary,
  getSubscriptions,
} from "@/lib/subscriptions";
import { formatDateIST, todayIST } from "@/lib/date";
import { formatINR } from "@/lib/money";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import {
  scanSubscriptionsAction,
  updateSubscriptionStatusAction,
} from "@/app/actions/subscriptions";
import { cn } from "@/lib/utils";
import type { SubscriptionRow } from "@/lib/types";

export const metadata: Metadata = { title: "Subscriptions" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

const frequencyLabel: Record<SubscriptionRow["frequency"], string> = {
  weekly: "Every week",
  monthly: "Every month",
  quarterly: "Every quarter",
  yearly: "Every year",
};

export default async function SubscriptionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const subscriptions = getSubscriptions(user.id);
  const summary = getSubscriptionSummary(user.id);
  const active = subscriptions.filter((item) => item.status === "active");
  const forgotten = subscriptions.filter((item) => item.status === "forgotten");
  const cancelled = subscriptions.filter((item) => item.status === "cancelled");
  const scanned = first(params.scanned);
  const today = todayIST();

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-emerald-700">The quiet leaks</p>
          <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
            Subscriptions
          </h1>
          <p className="mt-1 text-[14px] text-ink-500">
            Recurring payments found from your actual charges — never guessed from
            a single transaction.
          </p>
        </div>
        <form action={scanSubscriptionsAction}>
          <button
            type="submit"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            <RefreshCw className="h-4 w-4" /> Scan for recurring
          </button>
        </form>
      </div>

      {scanned ? (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/15 bg-emerald-50 px-4 py-3 text-[12px] font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          Scan complete. {scanned} recurring payment{scanned === "1" ? "" : "s"}{" "}
          detected from matching charges.
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          icon={Repeat2}
          label="Active subscriptions"
          value={String(summary.active)}
          note="two or more matching charges"
          tone="navy"
        />
        <SummaryCard
          icon={Wallet}
          label="Monthly commitment"
          value={formatINR(summary.monthlyPaise)}
          note={`${formatINR(summary.yearlyPaise)} a year`}
          tone="emerald"
        />
        <SummaryCard
          icon={AlertTriangle}
          label="May be forgotten"
          value={String(summary.forgotten)}
          note={`${formatINR(summary.forgottenYearlyPaise)}/year if active`}
          tone="amber"
        />
        <SummaryCard
          icon={CalendarClock}
          label="Next 30 days"
          value={String(
            active.filter((item) => {
              if (!item.next_expected_date) return false;
              return item.next_expected_date <= addDays(today, 30);
            }).length,
          )}
          note="upcoming renewals"
          tone="violet"
        />
      </div>

      {forgotten.length > 0 ? (
        <section className="rounded-3xl border border-amber-500/20 bg-amber-50/80 p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div className="flex-1">
              <h2 className="text-[15px] font-bold text-ink-950">
                Worth a gentle look
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-500">
                These recurring charges haven’t appeared when expected. They might
                be cancelled, paused, or simply billed on a different date. We
                won’t call them active without evidence.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {forgotten.map((subscription) => (
                  <div
                    key={subscription.id}
                    className="rounded-2xl border border-amber-500/15 bg-white/70 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CategoryIcon
                          icon={subscription.category_icon ?? "Repeat2"}
                          color={subscription.category_color ?? "#B58B62"}
                          size="sm"
                        />
                        <div>
                          <p className="text-[12px] font-bold text-ink-950">
                            {subscription.merchant}
                          </p>
                          <p className="text-[9.5px] text-ink-400">
                            Last seen{" "}
                            {subscription.last_seen_date
                              ? formatDateIST(subscription.last_seen_date, "d MMM")
                              : "unknown"}
                          </p>
                        </div>
                      </div>
                      <p className="tabular text-[12px] font-bold text-ink-950">
                        {formatINR(subscription.amount_paise)}
                      </p>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <form action={updateSubscriptionStatusAction}>
                        <input type="hidden" name="id" value={subscription.id} />
                        <input type="hidden" name="status" value="active" />
                        <button
                          type="submit"
                          className="rounded-lg bg-ink-950 px-2.5 py-1.5 text-[9.5px] font-bold text-cream-50"
                        >
                          Keep tracking
                        </button>
                      </form>
                      <form action={updateSubscriptionStatusAction}>
                        <input type="hidden" name="id" value={subscription.id} />
                        <input type="hidden" name="status" value="cancelled" />
                        <button
                          type="submit"
                          className="rounded-lg px-2.5 py-1.5 text-[9.5px] font-bold text-amber-700 hover:bg-amber-500/10"
                        >
                          Mark cancelled
                        </button>
                      </form>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {active.length === 0 ? (
        <EmptyState
          icon={Repeat2}
          title="No active subscriptions detected"
          description="Run a scan after importing a few months of transactions. PaisaPulse only flags a merchant after at least two matching charges with a regular rhythm."
          action={
            <form action={scanSubscriptionsAction}>
              <button
                type="submit"
                className={buttonClasses({ variant: "emerald", size: "sm" })}
              >
                <RefreshCw className="h-3.5 w-3.5" /> Scan transactions
              </button>
            </form>
          }
        />
      ) : (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
              Active recurring payments
            </h2>
            <span className="text-[10.5px] text-ink-400">
              {active.length} found
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {active.map((subscription) => {
              const yearlyCost =
                subscription.frequency === "weekly"
                  ? subscription.amount_paise * 52
                  : subscription.frequency === "quarterly"
                    ? subscription.amount_paise * 4
                    : subscription.frequency === "yearly"
                      ? subscription.amount_paise
                      : subscription.amount_paise * 12;
              return (
                <div
                  key={subscription.id}
                  className="card-hover rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <CategoryIcon
                        icon={subscription.category_icon ?? "Repeat2"}
                        color={subscription.category_color ?? "#9A6FC4"}
                        size="md"
                      />
                      <div>
                        <p className="text-[13.5px] font-bold text-ink-950">
                          {subscription.merchant}
                        </p>
                        <p className="mt-0.5 text-[10px] text-ink-400">
                          {frequencyLabel[subscription.frequency]}
                        </p>
                      </div>
                    </div>
                    <Badge tone="emerald">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Active
                    </Badge>
                  </div>

                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <p className="tabular text-[23px] font-extrabold tracking-[-0.04em] text-ink-950">
                        {formatINR(subscription.amount_paise)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-ink-400">
                        {formatINR(yearlyCost)} estimated yearly
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink-300">
                        Next expected
                      </p>
                      <p className="mt-1 text-[11.5px] font-bold text-ink-700">
                        {subscription.next_expected_date
                          ? formatDateIST(subscription.next_expected_date, "d MMM")
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[9.5px] text-ink-400">
                      <span>Detection confidence</span>
                      <span className="font-bold">{subscription.confidence}%</span>
                    </div>
                    <ProgressBar
                      value={subscription.confidence}
                      tone={subscription.confidence >= 85 ? "emerald" : "amber"}
                      className="mt-1.5 h-1.5"
                    />
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-ink-950/[0.05] pt-3">
                    <p className="text-[9.5px] text-ink-300">
                      {subscription.transaction_count} matching charges ·{" "}
                      {subscription.is_demo ? "Demo data" : "Detected"}
                    </p>
                    <form action={updateSubscriptionStatusAction}>
                      <input type="hidden" name="id" value={subscription.id} />
                      <input type="hidden" name="status" value="cancelled" />
                      <button
                        type="submit"
                        className="text-[9.5px] font-bold text-ink-400 hover:text-coral-600"
                      >
                        Not active?
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {cancelled.length > 0 ? (
        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/60 p-5">
          <h2 className="text-[13px] font-bold text-ink-950">Marked cancelled</h2>
          <p className="mt-1 text-[11px] text-ink-400">
            These are excluded from your recurring totals.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {cancelled.map((subscription) => (
              <div
                key={subscription.id}
                className="flex items-center gap-2 rounded-xl border border-ink-950/[0.06] bg-white px-3 py-2"
              >
                <span className="text-[11px] font-semibold text-ink-500">
                  {subscription.merchant}
                </span>
                <form action={updateSubscriptionStatusAction}>
                  <input type="hidden" name="id" value={subscription.id} />
                  <input type="hidden" name="status" value="active" />
                  <button
                    type="submit"
                    className="text-[9px] font-bold text-emerald-700 hover:underline"
                  >
                    Restore
                  </button>
                </form>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-ink-950/[0.07] bg-white/60 p-4">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[12px] font-bold text-ink-950">
              How detection works
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
              We look for at least two charges with a similar amount and a regular
              interval. A single charge never becomes a subscription. You can
              always mark something as cancelled.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-ink-950/[0.07] bg-white/60 p-4">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-500">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[12px] font-bold text-ink-950">
              A calmer renewal habit
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
              Review this page once a month. Even one forgotten subscription is
              money you can redirect towards something you actually love.
            </p>
            <Link
              href="/assistant"
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-violet-500 hover:underline"
            >
              Ask about subscriptions <Sparkles className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  note,
  tone,
}: {
  icon: typeof Repeat2;
  label: string;
  value: string;
  note: string;
  tone: "navy" | "emerald" | "amber" | "violet";
}) {
  const tones = {
    navy: "bg-ink-950/[0.05] text-ink-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-100 text-violet-500",
  };
  return (
    <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-4 shadow-card backdrop-blur-sm sm:p-5">
      <span
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-xl",
          tones[tone],
        )}
      >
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

function addDays(date: string, days: number): string {
  const parsed = new Date(`${date}T12:00:00+05:30`);
  parsed.setDate(parsed.getDate() + days);
  return parsed.toISOString().slice(0, 10);
}
