import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Choose a new password" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const token = first(params.token);

  return (
    <div className="rounded-[28px] border border-ink-950/[0.07] bg-white/80 p-6 shadow-lift backdrop-blur-sm sm:p-8">
      <p className="eyebrow text-emerald-700">Almost there</p>
      <h1 className="mt-2 text-[27px] font-extrabold tracking-[-0.04em] text-ink-950">
        Choose a new password
      </h1>
      {token ? (
        <>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-400">
            Setting a new password signs out every other device. Make it something
            you’ll remember.
          </p>
          <div className="mt-6">
            <ResetPasswordForm token={token} />
          </div>
        </>
      ) : (
        <>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-400">
            This page needs a valid reset link. Request a fresh one and try again.
          </p>
          <Link
            href="/forgot-password"
            className={buttonClasses({ variant: "primary", size: "md", className: "mt-5 w-full" })}
          >
            Request a new link
          </Link>
        </>
      )}
    </div>
  );
}
