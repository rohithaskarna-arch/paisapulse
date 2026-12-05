import type { Metadata } from "next";
import Link from "next/link";
import {
  BellRing,
  BookOpen,
  Brain,
  CircleHelp,
  FileSpreadsheet,
  Fingerprint,
  LockKeyhole,
  Mail,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Help & privacy" };
export const dynamic = "force-dynamic";

const faqs = [
  {
    question: "How is my daily budget calculated?",
    answer:
      "Your monthly spending budget is your income minus your savings target. We divide that by the divisor you chose — 30 days, the actual days in this month, or your salary cycle. Every expense reduces what’s left for today, and the number recalculates as you log spends.",
  },
  {
    question: "Why don’t transfers, credit-card bills and investments count as spending?",
    answer:
      "Moving money between your own accounts isn’t spending. Paying a credit-card bill would double-count the original card purchases, and investments are savings, not expenses. PaisaPulse excludes all three from spending totals so your daily budget stays honest.",
  },
  {
    question: "How does subscription detection work?",
    answer:
      "We need at least two charges from the same merchant with a similar amount and a regular interval. A single charge never becomes a subscription. If a recurring charge stops appearing when expected, we mark it as “may be forgotten” rather than assuming it’s active.",
  },
  {
    question: "What does the assistant know?",
    answer:
      "The assistant answers only from your own transactions, budgets and recaps. If the data isn’t there, it says so instead of inventing an answer. An optional OpenAI layer can rephrase responses, but the facts always come from your ledger.",
  },
  {
    question: "Can PaisaPulse connect to my bank automatically?",
    answer:
      "Not by default. Automated bank connectivity requires an RBI-regulated Account Aggregator and an FIU agreement. The integration boundary is built and disabled until those credentials and consent artefacts exist. Manual entry and CSV import work today.",
  },
  {
    question: "What happens to my data if I delete my account?",
    answer:
      "Everything tied to your account — transactions, budgets, subscriptions, notifications, sessions and preferences — is deleted immediately. You can export a JSON copy first from Settings.",
  },
];

export default function HelpPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow text-emerald-700">A calmer manual</p>
        <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
          Help & privacy
        </h1>
        <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-ink-500">
          How PaisaPulse works, what it stores, and the choices you always keep.
          Plain language, no fine-print games.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Feature
          icon={Wallet}
          title="Daily budget first"
          description="Income minus savings, divided across your chosen cycle. One number for today, not a wall of guilt."
          tone="emerald"
        />
        <Feature
          icon={FileSpreadsheet}
          title="CSV when you need it"
          description="Import a bank or UPI statement, review the parsed rows, and skip duplicates automatically."
          tone="violet"
        />
        <Feature
          icon={Sparkles}
          title="Nightly recaps"
          description="A short, friendly reflection on the day. Delivered in-app, by email or browser push."
          tone="amber"
        />
        <Feature
          icon={Repeat2}
          title="Evidence-based subscriptions"
          description="At least two matching charges before anything is called recurring. No guesses."
          tone="violet"
        />
        <Feature
          icon={Brain}
          title="Grounded assistant"
          description="Answers come from your real numbers. If the data isn’t there, it tells you."
          tone="emerald"
        />
        <Feature
          icon={BellRing}
          title="Your notification choices"
          description="Morning budget, nightly recap, weekly and monthly reports. Quiet hours are respected."
          tone="amber"
        />
      </div>

      <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-emerald-700" />
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink-950">
            Common questions
          </h2>
        </div>
        <div className="mt-4 divide-y divide-ink-950/[0.06]">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-3.5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-bold text-ink-950">
                {faq.question}
                <span className="text-ink-300 transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 max-w-3xl text-[11.5px] leading-relaxed text-ink-500">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
              Privacy in plain terms
            </h2>
          </div>
          <div className="mt-4 space-y-3 text-[11.5px] leading-relaxed text-ink-500">
            <p>
              <strong className="text-ink-800">We never ask for secrets.</strong>{" "}
              No net-banking passwords, UPI PINs, OTPs, card PINs or CVVs. Ever. If
              a screen asks for them, it isn’t PaisaPulse.
            </p>
            <p>
              <strong className="text-ink-800">Money stays in integer paise.</strong>{" "}
              Every amount is stored as whole paise to avoid floating-point errors.
              Currency is INR and dates use Asia/Kolkata.
            </p>
            <p>
              <strong className="text-ink-800">Your rows are yours.</strong> Every
              query is scoped to your user ID. Sessions are hashed, cookies are
              HTTP-only, and sensitive actions are written to an audit log without
              storing secrets.
            </p>
            <p>
              <strong className="text-ink-800">Export and delete on demand.</strong>{" "}
              Download a JSON copy or delete your account from{" "}
              <Link href="/settings" className="font-semibold text-emerald-700 hover:underline">
                Settings
              </Link>
              .
            </p>
          </div>
        </section>

        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6">
          <div className="flex items-center gap-2">
            <Fingerprint className="h-4 w-4 text-violet-500" />
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
              Security boundaries
            </h2>
          </div>
          <div className="mt-4 space-y-3">
            <SecurityRow
              icon={LockKeyhole}
              title="Passwords & sessions"
              description="Passwords are salted and hashed with scrypt. Session tokens are random and stored only as hashes."
            />
            <SecurityRow
              icon={ShieldCheck}
              title="Authorization on every query"
              description="The app scopes reads and writes to your user ID. A future Supabase deployment uses row-level security for the same guarantee."
            />
            <SecurityRow
              icon={Fingerprint}
              title="Account Aggregator, not screen scraping"
              description="Automatic bank sync is designed around RBI-regulated consent, never stored banking credentials."
            />
            <SecurityRow
              icon={Mail}
              title="Optional integrations"
              description="Email (Resend), AI (OpenAI) and Web Push are optional. The app works fully without them."
            />
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-4 rounded-3xl border border-emerald-500/15 bg-emerald-50/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-700">
            <CircleHelp className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-[15px] font-bold text-ink-950">
              Still have a question?
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-ink-500">
              Ask the assistant about your own money, or read the setup guide in the
              project README for operators.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/assistant"
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            <Sparkles className="h-3.5 w-3.5" /> Ask PaisaPulse
          </Link>
          <Link
            href="/notifications"
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            <BellRing className="h-3.5 w-3.5" /> Notification settings
          </Link>
        </div>
      </section>

      <p className="pb-4 text-center text-[10px] text-ink-300">
        PaisaPulse · Built for Indian salaries, UPI and real life ·{" "}
        <Badge tone="neutral">v1.0</Badge>
      </p>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  description,
  tone,
}: {
  icon: typeof Wallet;
  title: string;
  description: string;
  tone: "emerald" | "amber" | "violet";
}) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-100 text-violet-500",
  };
  return (
    <div className="rounded-3xl border border-ink-950/[0.07] bg-white/70 p-4 shadow-card">
      <span
        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${tones[tone]}`}
      >
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-3 text-[12.5px] font-bold text-ink-950">{title}</p>
      <p className="mt-1 text-[10.5px] leading-relaxed text-ink-400">
        {description}
      </p>
    </div>
  );
}

function SecurityRow({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof LockKeyhole;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink-950/[0.04] text-ink-500">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div>
        <p className="text-[11.5px] font-bold text-ink-800">{title}</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-400">
          {description}
        </p>
      </div>
    </div>
  );
}
