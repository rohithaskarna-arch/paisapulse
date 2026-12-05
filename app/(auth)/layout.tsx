import Link from "next/link";
import { ArrowUpRight, Check, MoonStar, ShieldCheck, Wallet } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mesh-cream min-h-screen">
      <div className="mx-auto grid min-h-screen max-w-[1240px] lg:grid-cols-[1.05fr_1fr]">
        <aside className="relative hidden overflow-hidden p-8 lg:flex lg:flex-col lg:justify-between">
          <div className="relative z-10">
            <Logo />
          </div>

          <div className="relative z-10 max-w-md">
            <p className="eyebrow text-emerald-700">Built for Indian money</p>
            <h2 className="mt-4 font-serif text-[52px] leading-[1.02] tracking-[-0.03em] text-ink-950">
              Your salary,
              <br />
              <span className="text-emerald-700">one day at a time.</span>
            </h2>
            <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-ink-500">
              PaisaPulse turns your income into a calm daily budget, reads your UPI
              and card spends, and writes you a friendly recap each night.
            </p>

            <div className="mt-8 space-y-3">
              <Benefit icon={Wallet} text="Income minus savings, split into a daily budget" />
              <Benefit icon={MoonStar} text="A nightly recap that never shames you" />
              <Benefit icon={ShieldCheck} text="No banking passwords, PINs or OTPs. Ever." />
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-3 rounded-2xl border border-ink-950/[0.07] bg-white/60 p-4 backdrop-blur-sm">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Check className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[12px] font-bold text-ink-950">
                Start with the demo account
              </p>
              <p className="text-[10.5px] text-ink-400">
                Real seeded transactions, budgets and recaps — no signup needed.
              </p>
            </div>
          </div>

          <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-violet-400/10 blur-3xl" />
        </aside>

        <main className="flex min-h-screen flex-col px-4 py-6 sm:px-8 lg:justify-center lg:py-10">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Logo />
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-ink-500"
            >
              Home <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mx-auto w-full max-w-md">{children}</div>
          <p className="mx-auto mt-8 max-w-md text-center text-[10px] leading-relaxed text-ink-300">
            PaisaPulse stores money as integer paise, uses IST dates and keeps each
            account’s data isolated.{" "}
            <Link href="/help" className="underline">
              Privacy
            </Link>
          </p>
        </main>
      </div>
    </div>
  );
}

function Benefit({
  icon: Icon,
  text,
}: {
  icon: typeof Wallet;
  text: string;
}) {
  return (
    <div className="flex items-center gap-2.5 text-[12px] font-semibold text-ink-600">
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/80 text-emerald-700 shadow-sm ring-1 ring-ink-950/[0.05]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      {text}
    </div>
  );
}
