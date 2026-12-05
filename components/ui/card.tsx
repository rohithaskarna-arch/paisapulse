import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-ink-950/[0.07] bg-white/80 shadow-card backdrop-blur-sm",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div>
        <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink-950">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-[13px] leading-relaxed text-ink-400">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
