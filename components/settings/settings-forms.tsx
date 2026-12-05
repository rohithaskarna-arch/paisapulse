"use client";

import { useActionState, useState } from "react";
import {
  Building2,
  CreditCard,
  KeyRound,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import {
  addBankAccountAction,
  changePasswordAction,
  deleteAccountAction,
  updateProfileAction,
} from "@/app/actions/settings";
import { initialActionState } from "@/lib/action-state";
import {
  FieldError,
  FormMessage,
  Hint,
  Input,
  Label,
  Select,
} from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Button, buttonClasses } from "@/components/ui/button";
import { paiseToRupees } from "@/lib/money";
import type { ProfileRow } from "@/lib/types";

export function ProfileForm({
  name,
  profile,
}: {
  name: string;
  profile: ProfileRow;
}) {
  const [state, formAction] = useActionState(updateProfileAction, initialActionState);
  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" defaultValue={name} required />
          <FieldError message={state.errors?.name?.[0]} />
        </div>
        <div>
          <Label htmlFor="salaryCreditDay">Salary credit day</Label>
          <Input
            id="salaryCreditDay"
            name="salaryCreditDay"
            type="number"
            min={1}
            max={31}
            defaultValue={profile.salary_credit_day}
            required
          />
          <FieldError message={state.errors?.salaryCreditDay?.[0]} />
        </div>
        <div>
          <Label htmlFor="monthlyIncome">Monthly income (₹)</Label>
          <Input
            id="monthlyIncome"
            name="monthlyIncome"
            inputMode="decimal"
            defaultValue={paiseToRupees(profile.monthly_income_paise)}
            required
          />
          <FieldError message={state.errors?.monthlyIncome?.[0]} />
        </div>
        <div>
          <Label htmlFor="savingsTarget">Monthly savings target (₹)</Label>
          <Input
            id="savingsTarget"
            name="savingsTarget"
            inputMode="decimal"
            defaultValue={paiseToRupees(profile.savings_target_paise)}
            required
          />
          <FieldError message={state.errors?.savingsTarget?.[0]} />
        </div>
      </div>
      <div>
        <Label htmlFor="budgetMethod">Daily budget divisor</Label>
        <Select
          id="budgetMethod"
          name="budgetMethod"
          defaultValue={profile.budget_method}
        >
          <option value="calendar_30">30-day month (simple)</option>
          <option value="days_in_month">Actual days in this month</option>
          <option value="salary_cycle">My salary cycle</option>
        </Select>
        <Hint>
          Your spending budget is income minus savings target, divided by this
          divisor. Changing it recalculates every daily budget instantly.
        </Hint>
        <FieldError message={state.errors?.budgetMethod?.[0]} />
      </div>
      <FormMessage status={state.status} message={state.message} />
      <SubmitButton variant="primary" size="md">
        Save profile
      </SubmitButton>
    </form>
  );
}

export function AddBankAccountForm() {
  const [state, formAction] = useActionState(addBankAccountAction, initialActionState);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClasses({ variant: "secondary", size: "sm" })}
      >
        <Plus className="h-3.5 w-3.5" /> Add account
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-ink-950/[0.08] bg-white/80 p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[12.5px] font-bold text-ink-950">Add a bank account</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg p-1 text-ink-400 hover:bg-ink-950/[0.05]"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <form action={formAction} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="accountName">Account name</Label>
            <Input id="accountName" name="name" placeholder="Salary account" required />
            <FieldError message={state.errors?.name?.[0]} />
          </div>
          <div>
            <Label htmlFor="institution">Bank</Label>
            <Input
              id="institution"
              name="institution"
              placeholder="HDFC Bank"
              required
            />
            <FieldError message={state.errors?.institution?.[0]} />
          </div>
          <div>
            <Label htmlFor="accountType">Type</Label>
            <Select id="accountType" name="accountType" defaultValue="savings">
              <option value="savings">Savings</option>
              <option value="current">Current</option>
              <option value="credit_card">Credit card</option>
              <option value="wallet">Wallet</option>
            </Select>
            <FieldError message={state.errors?.accountType?.[0]} />
          </div>
          <div>
            <Label htmlFor="last4">Last 4 digits</Label>
            <Input
              id="last4"
              name="last4"
              inputMode="numeric"
              maxLength={4}
              placeholder="4821"
              required
            />
            <FieldError message={state.errors?.last4?.[0]} />
          </div>
        </div>
        <Hint>
          We only store the last four digits. Never add net-banking passwords,
          UPI PINs, OTPs or card PINs.
        </Hint>
        <FormMessage status={state.status} message={state.message} />
        <SubmitButton variant="emerald" size="sm">
          Add account
        </SubmitButton>
      </form>
    </div>
  );
}

export function ChangePasswordForm() {
  const [state, formAction] = useActionState(changePasswordAction, initialActionState);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Label htmlFor="currentPassword">Current password</Label>
        <Input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
        />
        <FieldError message={state.errors?.currentPassword?.[0]} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="newPassword">New password</Label>
          <Input
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
          />
          <FieldError message={state.errors?.newPassword?.[0]} />
        </div>
        <div>
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
          />
          <FieldError message={state.errors?.confirmPassword?.[0]} />
        </div>
      </div>
      <Hint>At least 8 characters with one letter and one number.</Hint>
      <FormMessage status={state.status} message={state.message} />
      <SubmitButton variant="primary" size="md">
        <KeyRound className="h-4 w-4" /> Change password
      </SubmitButton>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, formAction] = useActionState(deleteAccountAction, initialActionState);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button
        type="button"
        variant="danger"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="h-3.5 w-3.5" /> Delete my account
      </Button>
    );
  }

  return (
    <div className="rounded-2xl border border-coral-500/25 bg-coral-50/60 p-4">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-coral-500/15 text-coral-600">
          <ShieldAlert className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[12.5px] font-bold text-ink-950">
            This permanently deletes everything
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
            Transactions, budgets, subscriptions, notifications and sessions are
            removed immediately. Export your data first if you want a copy.
          </p>
        </div>
      </div>
      <form action={formAction} className="mt-4 space-y-3">
        <div>
          <Label htmlFor="deletePassword">Password</Label>
          <Input
            id="deletePassword"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
          <FieldError message={state.errors?.password?.[0]} />
        </div>
        <div>
          <Label htmlFor="deleteConfirmation">
            Type DELETE to confirm
          </Label>
          <Input
            id="deleteConfirmation"
            name="confirmation"
            placeholder="DELETE"
            autoComplete="off"
            required
          />
          <FieldError message={state.errors?.confirmation?.[0]} />
        </div>
        <FormMessage status={state.status} message={state.message} />
        <div className="flex gap-2">
          <SubmitButton variant="danger" size="sm">
            Permanently delete
          </SubmitButton>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

export function AccountTypeIcon({ type }: { type: string }) {
  return type === "credit_card" ? (
    <CreditCard className="h-4 w-4" />
  ) : (
    <Building2 className="h-4 w-4" />
  );
}
