import type { Metadata } from "next";
import Link from "next/link";
import {
  Database,
  Eye,
  LockKeyhole,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import { getAssistantHistory } from "@/lib/assistant";
import { getDashboardData } from "@/lib/finance";
import { formatINR } from "@/lib/money";
import { AssistantChat } from "@/components/assistant/chat";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Ask PaisaPulse" };
export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const user = await requireOnboardedUser();
  const history = getAssistantHistory(user.id, 20);
  const dashboard = getDashboardData(user.id, user.profile);

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow text-emerald-700">Your money, explained</p>
        <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
          Ask PaisaPulse
        </h1>
        <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-ink-500">
          A financial assistant that reads your actual ledger before it answers.
          No generic advice, no invented transactions.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 xl:col-span-9">
          <AssistantChat
            initialMessages={history.map((message) => ({
              role: message.role,
              content: message.content,
            }))}
            userName={user.name}
          />
        </div>

        <aside className="space-y-4 lg:col-span-4 xl:col-span-3">
          <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Eye className="h-3.5 w-3.5" />
              </span>
              <p className="text-[12.5px] font-bold text-ink-950">
                What I can see
              </p>
            </div>
            <div className="mt-4 space-y-3">
              <ContextRow
                icon={ReceiptText}
                label="This month’s spend"
                value={formatINR(dashboard.monthSpentPaise)}
              />
              <ContextRow
                icon={Wallet}
                label="Spent today"
                value={`${formatINR(dashboard.todaySpentPaise)} / ${formatINR(dashboard.budgetMath.dailyBudgetPaise)}`}
              />
              <ContextRow
                icon={Database}
                label="Transactions this month"
                value={String(dashboard.transactionCount)}
              />
            </div>
            <p className="mt-4 border-t border-ink-950/[0.06] pt-3 text-[10px] leading-relaxed text-ink-400">
              I only see your account. I cannot see another user’s transactions,
              your password, UPI PIN, OTP or full bank account number.
            </p>
          </div>

          <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-500">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <p className="text-[12.5px] font-bold text-ink-950">Try asking</p>
            </div>
            <div className="mt-3 space-y-1.5">
              {[
                "Where did my money go this month?",
                "What subscriptions am I paying for?",
                "How much can I save by cutting food delivery?",
                "Show my category budgets",
              ].map((question) => (
                <p
                  key={question}
                  className="rounded-xl bg-cream-100/70 px-3 py-2 text-[10.5px] leading-relaxed text-ink-500"
                >
                  “{question}”
                </p>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-ink-950/[0.04] text-ink-600">
                <LockKeyhole className="h-3.5 w-3.5" />
              </span>
              <p className="text-[12.5px] font-bold text-ink-950">Privacy first</p>
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-ink-400">
              Answers are computed from your own records. If an optional AI model is
              enabled, it receives aggregated facts only — never your email,
              account numbers or session data.
            </p>
            <Link
              href="/help"
              className={buttonClasses({
                variant: "ghost",
                size: "sm",
                className: "mt-3 w-full justify-start px-0 text-emerald-700 hover:bg-transparent",
              })}
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Read the privacy note
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ContextRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof ReceiptText;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cream-100 text-ink-500">
        <Icon className="h-3 w-3" />
      </span>
      <span className="min-w-0 flex-1 text-[10.5px] text-ink-400">{label}</span>
      <span className="tabular text-right text-[10.5px] font-bold text-ink-950">
        {value}
      </span>
    </div>
  );
}
