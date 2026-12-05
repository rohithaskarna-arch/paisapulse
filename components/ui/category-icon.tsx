import {
  ArrowDownLeft,
  ArrowLeftRight,
  CarFront,
  Clapperboard,
  Coffee,
  Fuel,
  GraduationCap,
  HeartPulse,
  House,
  Plane,
  ReceiptText,
  Repeat2,
  Shapes,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  TrendingUp,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  ArrowDownLeft,
  ArrowLeftRight,
  CarFront,
  Clapperboard,
  Coffee,
  Fuel,
  GraduationCap,
  HeartPulse,
  House,
  Plane,
  ReceiptText,
  Repeat2,
  Shapes,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  TrendingUp,
  UtensilsCrossed,
  Zap,
};

export function CategoryIcon({
  icon,
  color,
  size = "md",
  className,
}: {
  icon: string;
  color: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const Icon = icons[icon] ?? Shapes;
  const sizes = {
    sm: { wrap: "h-8 w-8 rounded-xl", icon: "h-3.5 w-3.5" },
    md: { wrap: "h-10 w-10 rounded-[14px]", icon: "h-[18px] w-[18px]" },
    lg: { wrap: "h-12 w-12 rounded-2xl", icon: "h-5 w-5" },
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        sizes[size].wrap,
        className,
      )}
      style={{ backgroundColor: `${color}18`, color }}
    >
      <Icon className={sizes[size].icon} strokeWidth={1.9} />
    </span>
  );
}
