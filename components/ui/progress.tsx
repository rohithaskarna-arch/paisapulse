import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  tone = "emerald",
  className,
  trackClassName,
}: {
  value: number;
  tone?: "emerald" | "amber" | "coral" | "violet" | "navy";
  className?: string;
  trackClassName?: string;
}) {
  const tones = {
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
    coral: "bg-coral-500",
    violet: "bg-violet-500",
    navy: "bg-ink-950",
  };
  return (
    <div
      className={cn("h-2 w-full overflow-hidden rounded-full bg-ink-950/[0.06]", trackClassName)}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-700", tones[tone], className)}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}
