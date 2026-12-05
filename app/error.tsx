"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { buttonClasses } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("paisapulse_error_boundary", error);
  }, [error]);

  return (
    <div className="mesh-cream flex min-h-screen flex-col">
      <header className="px-4 py-5 sm:px-8">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-[28px] border border-coral-500/20 bg-white/85 p-7 text-center shadow-lift backdrop-blur-sm sm:p-9">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-coral-50 text-coral-600">
            <TriangleAlert className="h-5 w-5" />
          </span>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-coral-600">
            Something went sideways
          </p>
          <h1 className="mt-2 text-[26px] font-extrabold tracking-[-0.045em] text-ink-950">
            We couldn’t load this page
          </h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-400">
            Your data is safe. This is usually a temporary hiccup — try again, or
            head back to the overview.
          </p>
          {error.digest ? (
            <p className="mt-3 rounded-xl bg-ink-950/[0.04] px-3 py-2 text-[9.5px] font-mono text-ink-400">
              Reference: {error.digest}
            </p>
          ) : null}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={reset}
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
            <Link
              href="/dashboard"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              Back to overview
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
