import type { Metadata } from "next";
import Link from "next/link";
import { redirectIfAuthenticated } from "@/lib/auth";
import {
  DemoLoginForm,
  LoginForm,
} from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Sign in" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await redirectIfAuthenticated();
  const params = await searchParams;
  const demoStatus = first(params.demo);
  const resetSuccess = first(params.reset) === "1";

  return (
    <div className="rounded-[28px] border border-ink-950/[0.07] bg-white/80 p-6 shadow-lift backdrop-blur-sm sm:p-8">
      <p className="eyebrow text-emerald-700">Welcome back</p>
      <h1 className="mt-2 text-[27px] font-extrabold tracking-[-0.04em] text-ink-950">
        Sign in to PaisaPulse
      </h1>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-400">
        Pick up where you left off — your daily budget is waiting.
      </p>

      {demoStatus === "limited" ? (
        <p className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-50 px-4 py-3 text-[11.5px] font-medium text-amber-700">
          Too many demo sign-ins from this network. Try again a little later.
        </p>
      ) : null}
      {demoStatus === "unavailable" ? (
        <p className="mt-4 rounded-2xl border border-coral-500/20 bg-coral-50 px-4 py-3 text-[11.5px] font-medium text-coral-600">
          The demo account isn’t seeded on this deployment. Create an account or ask
          the operator to enable demo data.
        </p>
      ) : null}

      <div className="mt-6">
        <LoginForm resetSuccess={resetSuccess} />
      </div>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-ink-950/[0.08]" />
        <span className="text-[9.5px] font-bold uppercase tracking-[0.15em] text-ink-300">
          or try it first
        </span>
        <span className="h-px flex-1 bg-ink-950/[0.08]" />
      </div>

      <DemoLoginForm />
      <div className="mt-3 rounded-2xl bg-cream-100/80 px-4 py-3 text-[10.5px] leading-relaxed text-ink-500">
        Demo account: <strong className="text-ink-800">demo@paisapulse.in</strong>{" "}
        · password <strong className="text-ink-800">Demo@1234</strong>
        <br />
        Seeded with ₹1,00,000 income, ₹20,000 savings and real-looking UPI spends.
      </div>

      <p className="mt-5 text-center text-[10px] text-ink-300">
        By continuing you agree to the{" "}
        <Link href="/help" className="underline">
          privacy notice
        </Link>
        . We never ask for banking passwords, UPI PINs or OTPs.
      </p>
    </div>
  );
}
