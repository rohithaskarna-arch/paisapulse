import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mesh-cream flex min-h-screen flex-col">
      <header className="px-4 py-5 sm:px-8">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-[28px] border border-ink-950/[0.07] bg-white/80 p-7 text-center shadow-lift backdrop-blur-sm sm:p-9">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-950/[0.05] text-ink-500">
            <Compass className="h-5 w-5" />
          </span>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
            404 · Off the ledger
          </p>
          <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950">
            This page isn’t here
          </h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-400">
            The link may be old, or the page may have moved. Your money data is
            untouched.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link
              href="/dashboard"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <ArrowLeft className="h-4 w-4" /> Back to overview
            </Link>
            <Link
              href="/"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              Go home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
