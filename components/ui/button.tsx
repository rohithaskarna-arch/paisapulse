import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant =
  | "primary"
  | "emerald"
  | "secondary"
  | "ghost"
  | "danger"
  | "dark";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-ink-950 text-cream-50 shadow-[0_8px_24px_rgba(8,17,31,.18)] hover:bg-ink-800 active:bg-ink-950",
  emerald:
    "bg-emerald-600 text-white shadow-[0_8px_24px_rgba(10,145,102,.22)] hover:bg-emerald-700",
  secondary:
    "border border-ink-950/10 bg-white/80 text-ink-950 shadow-sm hover:border-ink-950/20 hover:bg-white",
  ghost: "text-ink-600 hover:bg-ink-950/[0.05] hover:text-ink-950",
  danger:
    "bg-coral-600 text-white shadow-[0_8px_24px_rgba(196,79,79,.18)] hover:bg-[#ad4141]",
  dark: "bg-white/10 text-cream-50 ring-1 ring-inset ring-white/15 hover:bg-white/15",
};

const sizes: Record<Size, string> = {
  sm: "h-9 rounded-xl px-3.5 text-[13px]",
  md: "h-11 rounded-2xl px-5 text-sm",
  lg: "h-12 rounded-2xl px-6 text-[15px]",
  icon: "h-10 w-10 rounded-xl",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}) {
  return (
    <button className={buttonClasses({ variant, size, className })} {...props}>
      {children}
    </button>
  );
}
