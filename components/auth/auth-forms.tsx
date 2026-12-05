"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, KeyRound, Mail, Sparkles } from "lucide-react";
import {
  forgotPasswordAction,
  loginAction,
  resetPasswordAction,
  signupAction,
} from "@/app/actions/auth";
import { initialActionState } from "@/lib/action-state";
import { FieldError, FormMessage, Hint, Input, Label } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { buttonClasses } from "@/components/ui/button";

export function LoginForm({ resetSuccess }: { resetSuccess: boolean }) {
  const [state, formAction] = useActionState(loginAction, initialActionState);
  return (
    <form action={formAction} className="space-y-4">
      {resetSuccess ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50 px-4 py-3 text-[12px] font-medium text-emerald-700">
          Your password was reset. Sign in with the new one.
        </div>
      ) : null}
      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
        <FieldError message={state.errors?.email?.[0]} />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <Link
            href="/forgot-password"
            className="mb-2 text-[11px] font-semibold text-emerald-700 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <FieldError message={state.errors?.password?.[0]} />
      </div>
      <FormMessage status={state.status} message={state.message} />
      <SubmitButton variant="primary" size="lg" className="w-full">
        Sign in <ArrowRight className="h-4 w-4" />
      </SubmitButton>
      <p className="text-center text-[12px] text-ink-400">
        New here?{" "}
        <Link href="/signup" className="font-bold text-emerald-700 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function DemoLoginForm() {
  return (
    <form action="/api/demo-login" method="post">
      <button
        type="submit"
        className={buttonClasses({ variant: "secondary", size: "lg", className: "w-full" })}
      >
        <Sparkles className="h-4 w-4" /> Explore the demo account
      </button>
    </form>
  );
}

export function SignupForm() {
  const [state, formAction] = useActionState(signupAction, initialActionState);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Label htmlFor="name">Your name</Label>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          placeholder="Ananya Sharma"
          required
        />
        <FieldError message={state.errors?.name?.[0]} />
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
        <FieldError message={state.errors?.email?.[0]} />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
        <Hint>At least 8 characters with one letter and one number.</Hint>
        <FieldError message={state.errors?.password?.[0]} />
      </div>
      <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-ink-950/[0.08] bg-white/60 p-3.5 text-[11px] leading-relaxed text-ink-500">
        <input
          type="checkbox"
          name="consent"
          className="mt-0.5 h-4 w-4 rounded border-ink-950/20 text-emerald-600 focus:ring-emerald-500"
          required
        />
        <span>
          I agree to PaisaPulse processing my financial data to calculate budgets
          and insights. I can export or delete it any time. No banking passwords or
          PINs are ever requested.
        </span>
      </label>
      <FieldError message={state.errors?.consent?.[0]} />
      <FormMessage status={state.status} message={state.message} />
      <SubmitButton variant="primary" size="lg" className="w-full">
        Create my account <ArrowRight className="h-4 w-4" />
      </SubmitButton>
      <p className="text-center text-[12px] text-ink-400">
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-emerald-700 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(
    forgotPasswordAction,
    initialActionState,
  );
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
        <FieldError message={state.errors?.email?.[0]} />
      </div>
      <FormMessage status={state.status} message={state.message} />
      {state.resetUrl ? (
        <div className="rounded-2xl border border-amber-500/20 bg-amber-50 p-3.5 text-[11px] leading-relaxed text-amber-700">
          <p className="font-bold">Local development reset link</p>
          <p className="mt-1">
            Email delivery isn’t configured, so here is the one-hour link:
          </p>
          <Link
            href={state.resetUrl}
            className="mt-2 block break-all font-semibold text-amber-800 underline"
          >
            {state.resetUrl}
          </Link>
        </div>
      ) : null}
      <SubmitButton variant="primary" size="lg" className="w-full">
        <Mail className="h-4 w-4" /> Send reset link
      </SubmitButton>
      <p className="text-center text-[12px] text-ink-400">
        Remembered it?{" "}
        <Link href="/login" className="font-bold text-emerald-700 hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useActionState(resetPasswordAction, initialActionState);
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <Label htmlFor="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
        <FieldError message={state.errors?.password?.[0]} />
      </div>
      <div>
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />
        <FieldError message={state.errors?.confirmPassword?.[0]} />
      </div>
      <Hint>At least 8 characters with one letter and one number.</Hint>
      <FormMessage status={state.status} message={state.message} />
      <SubmitButton variant="primary" size="lg" className="w-full">
        <KeyRound className="h-4 w-4" /> Set new password
      </SubmitButton>
      <p className="text-center text-[12px] text-ink-400">
        <Link href="/login" className="font-bold text-emerald-700 hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
