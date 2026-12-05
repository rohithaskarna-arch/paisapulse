import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "emerald" | "amber" | "coral" | "violet" | "navy";

const tones: Record<Tone, string> = {
  neutral: "bg-ink-950/[0.05] text-ink-600",
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-600",
  coral: "bg-coral-50 text-coral-600",
  violet: "bg-violet-100 text-violet-500",
  navy: "bg-ink-950 text-cream-50",
};

export function Badge({
  tone = "neutral",
  className,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none",
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusDot({
  tone = "emerald",
  pulse,
}: {
  tone?: "emerald" | "amber" | "coral";
  pulse?: boolean;
}) {
  const colors = {
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
    coral: "bg-coral-500",
  };
  return (
    <span className="relative flex h-2 w-2">
      {pulse ? (
        <span
          className={cn(
            "absolute inline-flex h-full w-full animate-ping rounded-full opacity-60",
            colors[tone],
          )}
        />
      ) : null}
      <span className={cn("relative inline-flex h-2 w-2 rounded-full", colors[tone])} />
    </span>
  );
}
