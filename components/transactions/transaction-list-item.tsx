import { ArrowDownLeft, ArrowLeftRight, TrendingUp } from "lucide-react";
import { CategoryIcon } from "@/components/ui/category-icon";
import { formatINR } from "@/lib/money";
import { formatTimeIST, relativeDayLabel } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { TransactionRow } from "@/lib/types";

export function TransactionListItem({
  transaction,
  compact = false,
  className,
}: {
  transaction: TransactionRow;
  compact?: boolean;
  className?: string;
}) {
  const isExpense = transaction.type === "expense";
  const isIncome = transaction.type === "income";
  return (
    <div
      className={cn(
        "group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-ink-950/[0.025]",
        className,
      )}
    >
      <CategoryIcon
        icon={transaction.category_icon ?? "Shapes"}
        color={transaction.category_color ?? "#8B95A7"}
        size={compact ? "sm" : "md"}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-semibold text-ink-950">
          {transaction.merchant}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-ink-400">
          {transaction.category_name}
          <span className="mx-1.5 text-ink-200">·</span>
          {formatTimeIST(transaction.occurred_at)}
          {transaction.account_name ? (
            <>
              <span className="mx-1.5 hidden text-ink-200 sm:inline">·</span>
              <span className="hidden sm:inline">{transaction.account_name}</span>
            </>
          ) : null}
        </p>
      </div>
      <div className="text-right">
        <p
          className={cn(
            "tabular text-[13.5px] font-bold",
            isIncome ? "text-emerald-600" : "text-ink-950",
          )}
        >
          {isIncome ? "+" : isExpense ? "−" : ""}
          {formatINR(transaction.amount_paise)}
        </p>
        <p className="mt-0.5 text-[10.5px] text-ink-400">
          {relativeDayLabel(transaction.occurred_on)}
        </p>
      </div>
      {!isExpense && !isIncome ? (
        <span className="hidden rounded-lg bg-ink-950/[0.04] p-1.5 text-ink-400 sm:inline-flex">
          {transaction.type === "investment" ? (
            <TrendingUp className="h-3.5 w-3.5" />
          ) : transaction.type === "refund" ? (
            <ArrowDownLeft className="h-3.5 w-3.5" />
          ) : (
            <ArrowLeftRight className="h-3.5 w-3.5" />
          )}
        </span>
      ) : null}
    </div>
  );
}
