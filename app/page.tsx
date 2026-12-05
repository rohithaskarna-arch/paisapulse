import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Brain,
  CalendarCheck,
  ChartNoAxesCombined,
  Check,
  FileSpreadsheet,
  Fingerprint,
  LockKeyhole,
  MoonStar,
  Repeat2,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Wallet,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { Logo } from "@/components/ui/logo";
import { CircularProgress } from "@/components/ui/circular-progress";
import { ProgressBar } from "@/components/ui/progress";
import { buttonClasses } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const features = [
  {
    icon: Wallet,
    title: "A daily budget, not a monthly blur",
    description:
      "Income minus savings, divided by your real cycle. One number for today that updates with every UPI spend.",
    tone: "emerald",
  },
  {
    icon: FileSpreadsheet,
    title: "Bring your own statement",
    description:
      "Import a bank or UPI CSV, review every parsed row, and skip duplicates automatically. Manual entry always works.",
    tone: "violet",
  },
  {
    icon: Sparkles,
    title: "Categorisation that learns",
    description:
      "Merchant rules improve as you correct them. Swiggy, Blinkit, Uber and your landlord all find their place.",
    tone: "amber",
  },
  {
    icon: MoonStar,
    title: "The nightly recap",
    description:
      "A short, friendly reflection on the day — budget, biggest expense and one gentle observation. No shaming.",
    tone: "amber",
  },
  {
    icon: Repeat2,
    title: "Subscriptions with evidence",
    description:
      "At least two matching charges before anything is called recurring. Forgotten ones are flagged cautiously.",
    tone: "violet",
  },
  {
    icon: Brain,
    title: "An assistant grounded in your data",
    description:
      "Ask where your money went. Answers come from your ledger, and it says so when the data isn’t there.",
    tone: "emerald",
  },
] as const;

const steps = [
  {
    number: "01",
    title: "Tell us your plan",
    description:
      "Monthly income, savings target and salary day. We calculate your daily spending budget instantly.",
  },
  {
    number: "02",
    title: "Add your spending",
    description:
      "Log an expense in seconds or import a CSV. Transfers, card bills and investments never inflate your spend.",
  },
  {
    number: "03",
    title: "Read your recap",
    description:
      "Each night, a calm summary lands in-app, by email or browser push. Tomorrow starts fresh.",
  },
];

export default async function LandingPage() {
  const user = await getSessionUser();
  const dashboardHref = user
    ? user.profile.onboarding_complete
      ? "/dashboard"
      : "/onboarding"
    : "/login";

  return (
    <div className="mesh-cream min-h-screen">
      <header className="sticky top-0 z-40 border-b border-ink-950/[0.05] bg-cream-50/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-6 text-[12px] font-semibold text-ink-500 md:flex">
            <a href="#how" className="transition hover:text-ink-950">
              How it works
            </a>
            <a href="#features" className="transition hover:text-ink-950">
              Features
            </a>
            <a href="#privacy" className="transition hover:text-ink-950">
              Privacy
            </a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link
                href={dashboardHref}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                Open dashboard <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className={buttonClasses({ variant: "ghost", size: "sm" })}
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:pb-24">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-white/70 px-3 py-1.5 text-[10.5px] font-bold text-emerald-700 shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Built for Indian salaries, UPI and real life
              </div>
              <h1 className="mt-5 max-w-xl text-[38px] font-extrabold leading-[1.02] tracking-[-0.055em] text-ink-950 sm:text-[54px]">
                Your money has a story.{" "}
                <span className="text-emerald-700">Read it daily.</span>
              </h1>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink-500">
                PaisaPulse turns your salary into a calm daily spending budget,
                sorts your UPI and card spends automatically, and writes you a
                friendly recap each night — without judgement.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={user ? dashboardHref : "/signup"}
                  className={buttonClasses({ variant: "primary", size: "lg" })}
                >
                  {user ? "Open your dashboard" : "Create your free account"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <form action="/api/demo-login" method="post">
                  <button
                    type="submit"
                    className={buttonClasses({ variant: "secondary", size: "lg" })}
                  >
                    <Sparkles className="h-4 w-4" /> Explore the demo
                  </button>
                </form>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10.5px] font-semibold text-ink-400">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" /> No card required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" /> Demo account ready
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" /> Data export anytime
                </span>
              </div>
            </div>

            <div className="relative animate-fade-up [animation-delay:120ms]">
              <div className="pointer-events-none absolute -right-6 -top-8 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-8 -left-8 h-48 w-48 rounded-full bg-emerald-400/20 blur-3xl" />
              <div className="relative overflow-hidden rounded-[30px] mesh-dark p-5 text-cream-50 shadow-lift sm:p-7">
                <div className="grain absolute inset-0" />
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="eyebrow text-emerald-400">Today’s budget</p>
                      <p className="mt-1 text-[10.5px] text-ink-300">
                        Tuesday, 5 May · 30-day month
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-400 ring-1 ring-inset ring-emerald-400/20">
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      On track
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="tabular text-[38px] font-extrabold leading-none tracking-[-0.06em] sm:text-[44px]">
                        ₹2,666.67
                      </p>
                      <p className="mt-2 text-[11px] text-ink-300">
                        per day · ₹80,000 monthly budget
                      </p>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-white/[0.08] bg-white/[0.05] p-2.5">
                          <p className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink-400">
                            Spent today
                          </p>
                          <p className="tabular mt-1 text-[13px] font-bold">₹2,800</p>
                        </div>
                        <div className="rounded-xl border border-white/[0.08] bg-white/[0.05] p-2.5">
                          <p className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink-400">
                            Remaining
                          </p>
                          <p className="tabular mt-1 text-[13px] font-bold text-amber-400">
                            −₹133
                          </p>
                        </div>
                      </div>
                    </div>
                    <CircularProgress value={105} tone="amber" size={132} strokeWidth={10}>
                      <span className="text-[24px] font-extrabold tracking-[-0.05em]">
                        105%
                      </span>
                      <span className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.15em] text-ink-400">
                        of today
                      </span>
                    </CircularProgress>
                  </div>

                  <div className="mt-5 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-3">
                    <div className="flex items-center gap-2">
                      <MoonStar className="h-3.5 w-3.5 text-amber-400" />
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-400">
                        Last night’s recap
                      </p>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-cream-100">
                      You spent ₹2,800 yesterday — ₹133 over your daily budget.
                      Food delivery was 32% of the day. A fresh start is already
                      here.
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                        <TrendingDown className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-[10px] font-bold">₹20,000 saved</p>
                        <p className="text-[8.5px] text-ink-400">of your ₹20,000 target</p>
                      </div>
                    </div>
                    <ProgressBar
                      value={100}
                      tone="emerald"
                      className="w-16"
                      trackClassName="bg-white/10"
                    />
                  </div>
                </div>
              </div>
              <p className="mt-3 text-center text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-300">
                Demo preview · real seeded data inside
              </p>
            </div>
          </div>
        </section>

        <section className="border-y border-ink-950/[0.06] bg-white/40 px-4 py-6 sm:px-6">
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-5 text-center sm:grid-cols-4">
            <Stat value="₹1,00,000" label="demo monthly income" />
            <Stat value="₹2,666.67" label="daily spending budget" />
            <Stat value="6 months" label="of realistic history" />
            <Stat value="0" label="banking secrets stored" />
          </div>
        </section>

        <section id="how" className="px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-5xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow text-emerald-700">Three quiet steps</p>
              <h2 className="mt-3 text-[30px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[38px]">
                Less spreadsheet, more clarity
              </h2>
              <p className="mt-3 text-[14px] leading-relaxed text-ink-500">
                No budgeting bootcamp. Just a plan, your actual spending and a
                nightly moment of reflection.
              </p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((step) => (
                <div
                  key={step.number}
                  className="card-hover rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card"
                >
                  <span className="inline-flex h-9 items-center rounded-xl bg-ink-950 px-3 text-[11px] font-bold text-emerald-400">
                    {step.number}
                  </span>
                  <h3 className="mt-4 text-[15px] font-bold text-ink-950">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-400">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-ink-950/[0.06] bg-white/40 px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-xl">
                <p className="eyebrow text-emerald-700">Everything in one place</p>
                <h2 className="mt-3 text-[30px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[38px]">
                  Built around the way India actually spends
                </h2>
              </div>
              <p className="max-w-xs text-[12px] leading-relaxed text-ink-400">
                UPI, cards, auto-debits, rent, SIPs and the chai you didn’t think
                about. All of it belongs in the same story.
              </p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon;
                const tones = {
                  emerald: "bg-emerald-50 text-emerald-700",
                  amber: "bg-amber-50 text-amber-600",
                  violet: "bg-violet-100 text-violet-500",
                };
                return (
                  <div
                    key={feature.title}
                    className="card-hover rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card"
                  >
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl ${tones[feature.tone]}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="mt-4 text-[14px] font-bold text-ink-950">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-400">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="privacy" className="px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <p className="eyebrow text-emerald-700">Privacy is the product</p>
              <h2 className="mt-3 text-[30px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[36px]">
                We never ask for your banking secrets
              </h2>
              <p className="mt-3 text-[13px] leading-relaxed text-ink-500">
                No net-banking passwords. No UPI PINs. No OTPs. No card PINs or
                CVVs. Automatic bank sync, when it arrives, will use an
                RBI-regulated Account Aggregator with explicit consent — not screen
                scraping.
              </p>
              <div className="mt-5 space-y-2.5">
                <PrivacyPoint
                  icon={LockKeyhole}
                  text="Passwords hashed with scrypt; sessions stored only as hashes"
                />
                <PrivacyPoint
                  icon={Fingerprint}
                  text="Every query scoped to your user ID, with audit logs for sensitive actions"
                />
                <PrivacyPoint
                  icon={ShieldCheck}
                  text="Export everything as JSON or delete your account on demand"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <MiniCard
                icon={CalendarCheck}
                title="Indian salary cycles"
                text="Budget from salary day to the day before the next credit."
              />
              <MiniCard
                icon={ChartNoAxesCombined}
                title="Honest analytics"
                text="Transfers, card bills and investments excluded to avoid double counting."
              />
              <MiniCard
                icon={BellRing}
                title="Quiet hours"
                text="Notifications respect the times you don’t want to hear from us."
              />
              <MiniCard
                icon={ArrowUpRight}
                title="No lock-in"
                text="Your data leaves as clean JSON whenever you want."
              />
            </div>
          </div>
        </section>

        <section className="px-4 pb-16 sm:px-6">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[32px] mesh-dark p-7 text-cream-50 shadow-lift sm:p-10">
            <div className="grain absolute" />
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <p className="eyebrow text-emerald-400">Start tonight</p>
                <h2 className="mt-2 max-w-md text-[28px] font-extrabold tracking-[-0.045em] sm:text-[34px]">
                  Give your salary a daily rhythm.
                </h2>
                <p className="mt-2 max-w-md text-[12px] leading-relaxed text-ink-300">
                  Set your plan in two minutes. Add one expense. See what a calm
                  money habit feels like.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                <Link
                  href={user ? dashboardHref : "/signup"}
                  className={buttonClasses({
                    variant: "emerald",
                    size: "lg",
                    className: "w-full sm:w-auto",
                  })}
                >
                  {user ? "Open dashboard" : "Create free account"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <form action="/api/demo-login" method="post" className="w-full sm:w-auto">
                  <button
                    type="submit"
                    className={buttonClasses({
                      variant: "dark",
                      size: "lg",
                      className: "w-full sm:w-auto",
                    })}
                  >
                    <Sparkles className="h-4 w-4" /> Try the demo first
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink-950/[0.06] bg-white/40 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="text-[10px] text-ink-300">
              © {new Date().getFullYear()} PaisaPulse
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-ink-400">
            <Link href="/login" className="hover:text-ink-950">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-ink-950">
              Create account
            </Link>
            <Link href="/help" className="hover:text-ink-950">
              Help & privacy
            </Link>
            <span className="text-ink-300">Made for India · INR · IST</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="tabular text-[18px] font-extrabold tracking-[-0.03em] text-ink-950 sm:text-[21px]">
        {value}
      </p>
      <p className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-ink-400">
        {label}
      </p>
    </div>
  );
}

function PrivacyPoint({
  icon: Icon,
  text,
}: {
  icon: typeof LockKeyhole;
  text: string;
}) {
  return (
    <div className="flex items-center gap-2.5 text-[11.5px] font-semibold text-ink-600">
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/80 text-emerald-700 shadow-sm ring-1 ring-ink-950/[0.05]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      {text}
    </div>
  );
}

function MiniCard({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Wallet;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-2xl border border-ink-950/[0.07] bg-white/70 p-4">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-ink-950/[0.04] text-ink-600">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <p className="mt-3 text-[11.5px] font-bold text-ink-950">{title}</p>
      <p className="mt-1 text-[10px] leading-relaxed text-ink-400">{text}</p>
    </div>
  );
}
