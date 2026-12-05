"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Info, Trash2, X } from "lucide-react";
import {
  deleteTransactionAction,
  saveTransactionAction,
} from "@/app/actions/transactions";
import { initialActionState } from "@/lib/action-state";
import { CategoryIcon } from "@/components/ui/category-icon";
import { FieldError, FormMessage, Input, Label, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { buttonClasses } from "@/components/ui/button";
import type { BankAccountRow, CategoryRow, TransactionRow } from "@/lib/types";

export function TransactionDialog({
  open,
  onClose,
  transaction,
  categories,
  accounts,
  merchants,
}: {
  open: boolean;
  onClose: () => void;
  transaction?: TransactionRow | null;
  categories: CategoryRow[];
  accounts: BankAccountRow[];
  merchants: string[];
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    }, 60);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-ink-950/55 backdrop-blur-[5px] animate-fade-in"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] border border-ink-950/10 bg-cream-50 p-5 shadow-lift animate-fade-up sm:max-w-[560px] sm:rounded-[28px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-emerald-700">
              {transaction ? "Edit transaction" : "New transaction"}
            </p>
            <h2
              id={titleId}
              className="mt-2 text-[22px] font-extrabold tracking-[-0.04em] text-ink-950"
            >
              {transaction ? "Update the details" : "What moved?"}
            </h2>
            <p className="mt-1 text-[12px] text-ink-400">
              Expenses update your daily budget instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-400 transition hover:bg-ink-950/[0.05] hover:text-ink-950"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <TransactionForm
          key={`${transaction?.id ?? "new"}-${open}`}
          transaction={transaction}
          categories={categories}
          accounts={accounts}
          merchants={merchants}
          onClose={onClose}
        />
      </div>
    </div>
  );
}

function TransactionForm({
  transaction,
  categories,
  accounts,
  merchants,
  onClose,
}: {
  transaction?: TransactionRow | null;
  categories: CategoryRow[];
  accounts: BankAccountRow[];
  merchants: string[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(saveTransactionAction, initialActionState);
  const [type, setType] = useState(transaction?.type ?? "expense");
  const todayIST = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  useEffect(() => {
    if (state.status === "success") {
      onClose();
      router.refresh();
    }
  }, [state.status, onClose, router]);

  const amountValue = transaction
    ? (transaction.amount_paise / 100).toFixed(2).replace(/\.00$/, "")
    : "";

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {transaction ? <input type="hidden" name="id" value={transaction.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
        <div>
          <Label htmlFor="merchant">Merchant or description</Label>
          <Input
            id="merchant"
            name="merchant"
            list="merchant-suggestions"
            placeholder="e.g. Blue Tokai Coffee"
            defaultValue={transaction?.merchant ?? ""}
            required
            autoComplete="off"
          />
          <datalist id="merchant-suggestions">
            {merchants.map((merchant) => (
              <option key={merchant} value={merchant} />
            ))}
          </datalist>
          <FieldError message={state.errors?.merchant?.[0]} />
        </div>
        <div>
          <Label htmlFor="amount">Amount (₹)</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-ink-400">
              ₹
            </span>
            <Input
              id="amount"
              name="amount"
              inputMode="decimal"
              placeholder="0"
              defaultValue={amountValue}
              className="pl-8 text-[17px] font-bold"
              required
            />
          </div>
          <FieldError message={state.errors?.amount?.[0]} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="type">Transaction type</Label>
          <Select
            id="type"
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value as typeof type)}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
            <option value="transfer">Transfer</option>
            <option value="investment">Investment / SIP</option>
            <option value="refund">Refund</option>
          </Select>
          <FieldError message={state.errors?.type?.[0]} />
        </div>
        <div>
          <Label htmlFor="categoryId">Category</Label>
          <Select
            id="categoryId"
            name="categoryId"
            defaultValue={transaction?.category_id ?? "auto"}
          >
            <option value="auto">Auto-detect</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <FieldError message={state.errors?.categoryId?.[0]} />
        </div>
      </div>

      {type === "transfer" || type === "investment" ? (
        <div className="flex items-start gap-2 rounded-2xl bg-ink-950/[0.035] px-3.5 py-3 text-[11.5px] leading-relaxed text-ink-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {type === "transfer"
            ? "Transfers and credit-card bill payments are tracked but never double-counted as spending."
            : "Investments are tracked as savings movements and excluded from spending totals."}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="occurredOn">Date</Label>
          <Input
            id="occurredOn"
            name="occurredOn"
            type="date"
            defaultValue={transaction?.occurred_on ?? todayIST}
            required
          />
          <FieldError message={state.errors?.occurredOn?.[0]} />
        </div>
        <div>
          <Label htmlFor="occurredTime">Time</Label>
          <Input
            id="occurredTime"
            name="occurredTime"
            type="time"
            defaultValue={
              transaction
                ? new Date(transaction.occurred_at).toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Asia/Kolkata",
                  })
                : "12:00"
            }
          />
        </div>
        <div>
          <Label htmlFor="paymentMethod">Paid with</Label>
          <Select
            id="paymentMethod"
            name="paymentMethod"
            defaultValue={transaction?.payment_method ?? "upi"}
          >
            <option value="upi">UPI</option>
            <option value="debit_card">Debit card</option>
            <option value="credit_card">Credit card</option>
            <option value="net_banking">Net banking</option>
            <option value="cash">Cash</option>
            <option value="auto_debit">Auto debit</option>
            <option value="other">Other</option>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="accountId">Account (optional)</Label>
        <Select
          id="accountId"
          name="accountId"
          defaultValue={transaction?.account_id ?? ""}
        >
          <option value="">No specific account</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name} · {account.institution}
              {account.last4 ? ` ····${account.last4}` : ""}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea
          id="notes"
          name="notes"
          placeholder="Anything you want to remember about this spend"
          defaultValue={transaction?.notes ?? ""}
        />
        <FieldError message={state.errors?.notes?.[0]} />
      </div>

      <FormMessage status={state.status} message={state.message} />

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
        {transaction ? (
          <button
            type="submit"
            formAction={deleteTransactionAction}
            onClick={(event) => {
              if (!window.confirm("Delete this transaction? This cannot be undone.")) {
                event.preventDefault();
              }
            }}
            className={buttonClasses({ variant: "ghost", size: "sm", className: "text-coral-600 hover:bg-coral-50" })}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        ) : (
          <span className="text-[10.5px] text-ink-400">
            Saved in your private ledger.
          </span>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            Cancel
          </button>
          <SubmitButton pendingText={transaction ? "Updating…" : "Adding…"}>
            {transaction ? "Save changes" : "Add transaction"}
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}

export function CategoryPreview({ category }: { category: CategoryRow }) {
  return (
    <span className="inline-flex items-center gap-2">
      <CategoryIcon icon={category.icon} color={category.color} size="sm" />
      {category.name}
    </span>
  );
}
