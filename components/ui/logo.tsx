import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-ink-950 shadow-[0_6px_16px_rgba(8,17,31,.2)]",
        className,
      )}
    >
      <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
        <path
          d="M7 22.5h6.2l2.8-7 4.4 11 3-8h5.6"
          fill="none"
          stroke="#3fc79a"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27.5" cy="10" r="2.2" fill="#f6f3ea" />
      </svg>
    </span>
  );
}

export function Logo({
  href = "/",
  light = false,
  compact = false,
}: {
  href?: string;
  light?: boolean;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <LogoMark />
      {!compact ? (
        <span
          className={cn(
            "text-[18px] font-extrabold tracking-[-0.04em]",
            light ? "text-cream-50" : "text-ink-950",
          )}
        >
          Paisa<span className={light ? "text-emerald-400" : "text-emerald-600"}>Pulse</span>
        </span>
      ) : null}
    </Link>
  );
}
