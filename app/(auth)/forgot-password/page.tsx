import type { Metadata } from "next";
import { redirectIfAuthenticated } from "@/lib/auth";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Reset password" };

export default async function ForgotPasswordPage() {
  await redirectIfAuthenticated();
  return (
    <div className="rounded-[28px] border border-ink-950/[0.07] bg-white/80 p-6 shadow-lift backdrop-blur-sm sm:p-8">
      <p className="eyebrow text-emerald-700">No panic</p>
      <h1 className="mt-2 text-[27px] font-extrabold tracking-[-0.04em] text-ink-950">
        Reset your password
      </h1>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-400">
        Enter your email and we’ll prepare a one-hour reset link. If the account
        exists, it will arrive in your inbox when email delivery is configured.
      </p>
      <div className="mt-6">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
