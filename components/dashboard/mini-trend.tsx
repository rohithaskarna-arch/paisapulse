import { formatINR } from "@/lib/money";
import { weekdayShort } from "@/lib/date";
import { cn } from "@/lib/utils";

export function MiniTrend({
  data,
}: {
  data: Array<{ date: string; spentPaise: number; budgetPaise: number }>;
}) {
  const max = Math.max(
    ...data.map((item) => item.spentPaise),
    ...data.map((item) => item.budgetPaise),
    1,
  );
  return (
    <div className="flex h-36 items-end gap-2 sm:gap-3">
      {data.map((item, index) => {
        const height = Math.max(5, (item.spentPaise / max) * 100);
        const over = item.spentPaise > item.budgetPaise;
        const isToday = index === data.length - 1;
        return (
          <div
            key={item.date}
            className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
            title={`${weekdayShort(item.date)}: ${formatINR(item.spentPaise)}`}
          >
            <div className="relative flex w-full flex-1 items-end">
              <div
                className={cn(
                  "w-full rounded-t-[7px] transition-all duration-500",
                  isToday
                    ? "bg-emerald-600"
                    : over
                      ? "bg-coral-400/70"
                      : "bg-ink-200 group-hover:bg-ink-300",
                )}
                style={{ height: `${height}%` }}
              />
            </div>
            <span
              className={cn(
                "text-[9.5px] font-semibold",
                isToday ? "text-ink-950" : "text-ink-400",
              )}
            >
              {weekdayShort(item.date).slice(0, 1)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
