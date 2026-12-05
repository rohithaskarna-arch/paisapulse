"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Pencil, ReceiptText } from "lucide-react";
import { CategoryIcon } from "@/components/ui/category-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { TransactionDialog } from "@/components/transactions/transaction-dialog";
import { formatINR } from "@/lib/money";
import { formatDateIST, formatTimeIST } from "@/lib/date";
import { cn } from "@/lib/utils";
import type {
  BankAccountRow,
  CategoryRow,
  TransactionRow,
} from "@/lib/types";

const paymentLabels: Record<string, string> = {
  upi: "UPI",
  debit_card: "Debit card",
  credit_card: "Credit card",
  net_banking: "Net banking",
  cash: "Cash",
  auto_debit: "Auto debit",
  other: "Other",
};

const typeLabels: Record<string, string> = {
  expense: "Expense",
  income: "Income",
  transfer: "Transfer",
  refund: "Refund",
  investment: "Investment",
};

export function TransactionsTable({
  transactions,
  categories,
  accounts,
  merchants,
  initialOpen,
  total,
  page,
  totalPages,
  baseQuery = "",
}: {
  transactions: TransactionRow[];
  categories: CategoryRow[];
  accounts: BankAccountRow[];
  merchants: string[];
  initialOpen: boolean;
  total: number;
  page: number;
  totalPages: number;
  baseQuery?: string;
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(initialOpen);
  const [editing, setEditing] = useState<TransactionRow | null>(null);

  return (
    <>
      {transactions.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No transactions match"
          description="Try clearing the filters, or add a new expense to get started."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                Add transaction
              </button>
              <Link
                href="/transactions"
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                Clear filters
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-3xl border border-ink-950/[0.07] bg-white/80 shadow-card backdrop-blur-sm lg:block">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-ink-950/[0.06] bg-cream-100/50">
                  <th className="px-5 py-3.5 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                    Transaction
                  </th>
                  <th className="px-4 py-3.5 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                    Category
                  </th>
                  <th className="px-4 py-3.5 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                    Method
                  </th>
                  <th className="px-4 py-3.5 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                    Date
                  </th>
                  <th className="px-4 py-3.5 text-right text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                    Amount
                  </th>
                  <th className="w-14 px-3 py-3.5" />
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => {
                  const isIncome = transaction.type === "income";
                  return (
                    <tr
                      key={transaction.id}
                      className="group border-b border-ink-950/[0.045] transition last:border-0 hover:bg-cream-100/40"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <CategoryIcon
                            icon={transaction.category_icon ?? "Shapes"}
                            color={transaction.category_color ?? "#8B95A7"}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="max-w-[240px] truncate text-[13.5px] font-semibold text-ink-950">
                                {transaction.merchant}
                              </p>
                              {transaction.is_demo ? (
                                <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wider text-amber-600">
                                  Demo
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-0.5 max-w-[280px] truncate text-[10.5px] text-ink-400">
                              {transaction.account_name ?? "No account"}
                              {transaction.notes ? ` · ${transaction.notes}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-[11.5px] font-semibold text-ink-600">
                          {transaction.category_name}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-[11.5px] text-ink-500">
                          {paymentLabels[transaction.payment_method] ?? "Other"}
                        </span>
                        {transaction.type !== "expense" ? (
                          <span className="ml-1.5 text-[9.5px] font-bold uppercase tracking-wider text-ink-300">
                            {typeLabels[transaction.type]}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-[11.5px] font-semibold text-ink-600">
                          {formatDateIST(transaction.occurred_on, "d MMM yyyy")}
                        </p>
                        <p className="text-[10px] text-ink-400">
                          {formatTimeIST(transaction.occurred_at)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <p
                          className={cn(
                            "tabular text-[13px] font-bold",
                            isIncome ? "text-emerald-600" : "text-ink-950",
                          )}
                        >
                          {isIncome ? "+" : transaction.type === "expense" ? "−" : ""}
                          {formatINR(transaction.amount_paise)}
                        </p>
                        {transaction.source === "csv" ? (
                          <p className="text-[9.5px] text-ink-300">CSV import</p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3.5">
                        <button
                          type="button"
                          onClick={() => setEditing(transaction)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-300 opacity-0 transition hover:bg-ink-950/[0.05] hover:text-ink-950 group-hover:opacity-100"
                          aria-label={`Edit ${transaction.merchant}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-2.5 lg:hidden">
            {transactions.map((transaction) => {
              const isIncome = transaction.type === "income";
              return (
                <button
                  key={transaction.id}
                  type="button"
                  onClick={() => setEditing(transaction)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-ink-950/[0.07] bg-white/80 p-3.5 text-left shadow-sm"
                >
                  <CategoryIcon
                    icon={transaction.category_icon ?? "Shapes"}
                    color={transaction.category_color ?? "#8B95A7"}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink-950">
                      {transaction.merchant}
                    </p>
                    <p className="mt-0.5 truncate text-[10.5px] text-ink-400">
                      {transaction.category_name} ·{" "}
                      {formatDateIST(transaction.occurred_on, "d MMM")} ·{" "}
                      {paymentLabels[transaction.payment_method]}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={cn(
                        "tabular text-[13px] font-bold",
                        isIncome ? "text-emerald-600" : "text-ink-950",
                      )}
                    >
                      {isIncome ? "+" : transaction.type === "expense" ? "−" : ""}
                      {formatINR(transaction.amount_paise)}
                    </p>
                    <p className="mt-0.5 flex items-center justify-end gap-0.5 text-[9.5px] text-ink-300">
                      Edit <ArrowUpRight className="h-2.5 w-2.5" />
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-[11.5px] text-ink-400">
              Showing {transactions.length} of {total} transactions
            </p>
            {totalPages > 1 ? (
              <div className="flex items-center gap-1.5">
                {Array.from({ length: Math.min(totalPages, 7) }, (_, index) => {
                  const pageNumber = index + 1;
                  return (
                    <Link
                      key={pageNumber}
                      href={`/transactions?${baseQuery ? `${baseQuery}&` : ""}page=${pageNumber}`}
                      className={cn(
                        "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[11px] font-bold transition",
                        pageNumber === page
                          ? "bg-ink-950 text-cream-50"
                          : "text-ink-500 hover:bg-ink-950/[0.05]",
                      )}
                    >
                      {pageNumber}
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>
        </>
      )}

      <TransactionDialog
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          if (initialOpen) router.replace("/transactions");
        }}
        categories={categories}
        accounts={accounts}
        merchants={merchants}
      />
      <TransactionDialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        transaction={editing}
        categories={categories}
        accounts={accounts}
        merchants={merchants}
      />
    </>
  );
}
