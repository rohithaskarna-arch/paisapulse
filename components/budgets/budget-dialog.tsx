"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Plus, SlidersHorizontal, Trash2, X } from "lucide-react";
import {
  deleteBudgetAction,
  saveBudgetAction,
} from "@/app/actions/budgets";
import { initialActionState } from "@/lib/action-state";
import { FieldError, FormMessage, Input, Label, Select } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { buttonClasses } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/category-icon";
import type { BudgetRow, CategoryRow } from "@/lib/types";

export function NewBudgetButton({
  categories,
  month,
  variant = "primary",
  className,
}: {
  categories: CategoryRow[];
  month: string;
  variant?: "primary" | "secondary" | "emerald";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClasses({ variant, size: "md", className })}
      >
        <Plus className="h-4 w-4" /> New budget
      </button>
      <BudgetDialog
        open={open}
        onClose={() => setOpen(false)}
        categories={categories}
        month={month}
      />
    </>
  );
}

export function EditBudgetButton({
  budget,
  categories,
  month,
}: {
  budget: BudgetRow;
  categories: CategoryRow[];
  month: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[10.5px] font-bold text-ink-500 transition hover:bg-ink-950/[0.05] hover:text-ink-950"
      >
        <SlidersHorizontal className="h-3 w-3" />
        Edit
      </button>
      <BudgetDialog
        open={open}
        onClose={() => setOpen(false)}
        budget={budget}
        categories={categories}
        month={month}
      />
    </>
  );
}

function BudgetDialog({
  open,
  onClose,
  budget,
  categories,
  month,
}: {
  open: boolean;
  onClose: () => void;
  budget?: BudgetRow;
  categories: CategoryRow[];
  month: string;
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
      panelRef.current?.querySelector<HTMLSelectElement>("select")?.focus();
    }, 50);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-ink-950/55 backdrop-blur-[5px] animate-fade-in"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] border border-ink-950/10 bg-cream-50 p-5 shadow-lift animate-fade-up sm:max-w-[500px] sm:rounded-[28px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-emerald-700">
              {budget ? "Adjust budget" : "Category budget"}
            </p>
            <h2
              id={titleId}
              className="mt-2 text-[22px] font-extrabold tracking-[-0.04em] text-ink-950"
            >
              {budget ? "Fine-tune the limit" : "Give a category a limit"}
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-400">
              Gentle nudges at 70%, 90% and 100%. No judgement attached.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-400 transition hover:bg-ink-950/[0.05]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <BudgetForm
          key={`${budget?.id ?? "new"}-${open}`}
          budget={budget}
          categories={categories}
          month={month}
          onClose={onClose}
        />
      </div>
    </div>
  );
}

function BudgetForm({
  budget,
  categories,
  month,
  onClose,
}: {
  budget?: BudgetRow;
  categories: CategoryRow[];
  month: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(saveBudgetAction, initialActionState);
  const [categoryId, setCategoryId] = useState(
    budget?.category_id ?? categories[0]?.id ?? "",
  );

  useEffect(() => {
    if (state.status === "success") {
      onClose();
      router.refresh();
    }
  }, [state.status, onClose, router]);

  const selected = categories.find((category) => category.id === categoryId);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {budget ? <input type="hidden" name="id" value={budget.id} /> : null}
      <input type="hidden" name="month" value={month} />

      <div>
        <Label htmlFor="budget-category">Category</Label>
        <Select
          id="budget-category"
          name="categoryId"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          required
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        {selected ? (
          <div className="mt-2 flex items-center gap-2 text-[11px] text-ink-400">
            <CategoryIcon icon={selected.icon} color={selected.color} size="sm" />
            This budget applies only to {selected.name.toLowerCase()} in the
            selected month.
          </div>
        ) : null}
        <FieldError message={state.errors?.categoryId?.[0]} />
      </div>

      <div>
        <Label htmlFor="budget-amount">Monthly limit (₹)</Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-ink-400">
            ₹
          </span>
          <Input
            id="budget-amount"
            name="amount"
            inputMode="decimal"
            placeholder="5,000"
            defaultValue={
              budget ? (budget.amount_paise / 100).toFixed(0) : ""
            }
            className="pl-8 text-[17px] font-bold"
            required
          />
        </div>
        <FieldError message={state.errors?.amount?.[0]} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="warn-threshold">Gentle nudge at</Label>
          <Select
            id="warn-threshold"
            name="warnThreshold"
            defaultValue={String(budget?.warn_threshold ?? 70)}
          >
            {[50, 60, 70, 80].map((value) => (
              <option key={value} value={value}>
                {value}%
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="alert-threshold">Stronger alert at</Label>
          <Select
            id="alert-threshold"
            name="alertThreshold"
            defaultValue={String(budget?.alert_threshold ?? 90)}
          >
            {[80, 90, 95, 100].map((value) => (
              <option key={value} value={value}>
                {value}%
              </option>
            ))}
          </Select>
        </div>
      </div>

      <FormMessage status={state.status} message={state.message} />

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
        {budget ? (
          <button
            type="submit"
            formAction={deleteBudgetAction}
            onClick={(event) => {
              if (!window.confirm("Remove this category budget?")) {
                event.preventDefault();
              }
            }}
            className={buttonClasses({
              variant: "ghost",
              size: "sm",
              className: "text-coral-600 hover:bg-coral-50",
            })}
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove
          </button>
        ) : (
          <span className="text-[10.5px] text-ink-400">
            You can change this any time.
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
          <SubmitButton pendingText="Saving…">
            {budget ? "Save budget" : "Create budget"}
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
