import type { Metadata } from "next";
import { redirectIfAuthenticated } from "@/lib/auth";
import { SignupForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage() {
  await redirectIfAuthenticated();
  return (
    <div className="rounded-[28px] border border-ink-950/[0.07] bg-white/80 p-6 shadow-lift backdrop-blur-sm sm:p-8">
      <p className="eyebrow text-emerald-700">Start fresh</p>
      <h1 className="mt-2 text-[27px] font-extrabold tracking-[-0.04em] text-ink-950">
        Create your account
      </h1>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-400">
        Two minutes now, a calmer relationship with your salary for the rest of the
        month.
      </p>
      <div className="mt-6">
        <SignupForm />
      </div>
    </div>
  );
}
