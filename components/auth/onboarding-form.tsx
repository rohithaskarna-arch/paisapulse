"use client";

import { useEffect, useMemo, useState } from "react";
import { useActionState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Building2,
  CalendarDays,
  Check,
  Landmark,
  Sparkles,
  Wallet,
} from "lucide-react";
import { onboardingAction } from "@/app/actions/auth";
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
import { Button } from "@/components/ui/button";
import { formatINR, parseINRToPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

const methods = [
  {
    value: "calendar_30",
    title: "30-day month",
    description: "Simple and predictable. Same daily number every month.",
    icon: CalendarDays,
  },
  {
    value: "days_in_month",
    title: "Actual days",
    description: "Adjusts for 28–31 day months so the month always adds up.",
    icon: CalendarDays,
  },
  {
    value: "salary_cycle",
    title: "My salary cycle",
    description: "Budget from salary day to the day before the next one.",
    icon: Wallet,
  },
] as const;

function divisorFor(method: string, salaryDay: number): number {
  if (method === "calendar_30") return 30;
  if (method === "days_in_month") {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  }
  const day = Math.min(Math.max(salaryDay || 1, 1), 28);
  const now = new Date();
  let start = new Date(now.getFullYear(), now.getMonth(), day);
  if (now.getDate() < day) {
    start = new Date(now.getFullYear(), now.getMonth() - 1, day);
  }
  const end = new Date(start.getFullYear(), start.getMonth() + 1, day - 1);
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1);
}

export function OnboardingForm({ name }: { name: string }) {
  const [state, formAction] = useActionState(onboardingAction, initialActionState);
  const [step, setStep] = useState(1);
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [savingsTarget, setSavingsTarget] = useState("");
  const [salaryCreditDay, setSalaryCreditDay] = useState("1");
  const [budgetMethod, setBudgetMethod] = useState("calendar_30");

  const preview = useMemo(() => {
    try {
      const income = parseINRToPaise(monthlyIncome || "0");
      const savings = parseINRToPaise(savingsTarget || "0");
      const spendable = Math.max(0, income - savings);
      const divisor = divisorFor(budgetMethod, Number(salaryCreditDay));
      return {
        income,
        savings,
        spendable,
        divisor,
        daily: Math.round(spendable / Math.max(1, divisor)),
        valid: income > 0 && savings < income,
      };
    } catch {
      return { income: 0, savings: 0, spendable: 0, divisor: 30, daily: 0, valid: false };
    }
  }, [monthlyIncome, savingsTarget, budgetMethod, salaryCreditDay]);

  useEffect(() => {
    if (state.status !== "error" || !state.errors) return;
    if (state.errors.monthlyIncome || state.errors.savingsTarget) setStep(1);
    else if (state.errors.salaryCreditDay || state.errors.budgetMethod) setStep(2);
  }, [state]);

  return (
    <form action={formAction} className="space-y-6">
      <div className="flex items-center gap-2">
        {[1, 2, 3].map((index) => (
          <div key={index} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition",
                step > index
                  ? "bg-emerald-600 text-white"
                  : step === index
                    ? "bg-ink-950 text-cream-50"
                    : "bg-ink-950/[0.06] text-ink-400",
              )}
            >
              {step > index ? <Check className="h-3.5 w-3.5" /> : index}
            </span>
            {index < 3 ? (
              <span
                className={cn(
                  "h-1 flex-1 rounded-full transition",
                  step > index ? "bg-emerald-500" : "bg-ink-950/[0.07]",
                )}
              />
            ) : null}
          </div>
        ))}
      </div>

      <section className={step === 1 ? "space-y-5" : "hidden"}>
        <div>
          <p className="eyebrow text-emerald-700">Step 1 · Your plan</p>
          <h2 className="mt-2 text-[24px] font-extrabold tracking-[-0.04em] text-ink-950">
            Hi {name.split(" ")[0]}, what comes in?
          </h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-400">
            Use your usual monthly take-home salary. You can change this any time.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="monthlyIncome">Monthly income (₹)</Label>
            <Input
              id="monthlyIncome"
              name="monthlyIncome"
              inputMode="decimal"
              placeholder="1,00,000"
              value={monthlyIncome}
              onChange={(event) => setMonthlyIncome(event.target.value)}
              required
            />
            <FieldError message={state.errors?.monthlyIncome?.[0]} />
          </div>
          <div>
            <Label htmlFor="savingsTarget">Savings target (₹)</Label>
            <Input
              id="savingsTarget"
              name="savingsTarget"
              inputMode="decimal"
              placeholder="20,000"
              value={savingsTarget}
              onChange={(event) => setSavingsTarget(event.target.value)}
              required
            />
            <FieldError message={state.errors?.savingsTarget?.[0]} />
          </div>
        </div>

        <div className="rounded-3xl border border-emerald-500/15 bg-emerald-50/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-emerald-700">
                Your spending budget
              </p>
              <p className="mt-1 text-[12px] text-ink-500">
                {formatINR(preview.income)} income − {formatINR(preview.savings)}{" "}
                savings
              </p>
            </div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-emerald-700">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <div>
              <p className="tabular text-[30px] font-extrabold leading-none tracking-[-0.05em] text-ink-950">
                {formatINR(preview.daily)}
              </p>
              <p className="mt-1 text-[10.5px] text-ink-400">
                per day · {formatINR(preview.spendable)} over {preview.divisor} days
              </p>
            </div>
            {preview.valid ? (
              <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[9px] font-bold text-white">
                Ready
              </span>
            ) : (
              <span className="rounded-full bg-ink-950/[0.06] px-2.5 py-1 text-[9px] font-bold text-ink-400">
                Add amounts
              </span>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="button" variant="primary" size="md" onClick={() => setStep(2)}>
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>

      <section className={step === 2 ? "space-y-5" : "hidden"}>
        <div>
          <p className="eyebrow text-emerald-700">Step 2 · Your cycle</p>
          <h2 className="mt-2 text-[24px] font-extrabold tracking-[-0.04em] text-ink-950">
            How should we divide the month?
          </h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-400">
            Pick the rhythm that matches how your salary actually arrives.
          </p>
        </div>

        <div>
          <Label htmlFor="salaryCreditDay">Salary credit day</Label>
          <Select
            id="salaryCreditDay"
            name="salaryCreditDay"
            value={salaryCreditDay}
            onChange={(event) => setSalaryCreditDay(event.target.value)}
          >
            {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => (
              <option key={day} value={day}>
                Day {day}
              </option>
            ))}
          </Select>
          <Hint>Days 29–31 are treated as the last day of shorter months.</Hint>
          <FieldError message={state.errors?.salaryCreditDay?.[0]} />
        </div>

        <input type="hidden" name="budgetMethod" value={budgetMethod} />
        <div className="space-y-2.5">
          {methods.map((method) => {
            const Icon = method.icon;
            const active = budgetMethod === method.value;
            return (
              <button
                key={method.value}
                type="button"
                onClick={() => setBudgetMethod(method.value)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition",
                  active
                    ? "border-emerald-500/30 bg-emerald-50/70 shadow-sm"
                    : "border-ink-950/[0.07] bg-white/60 hover:border-ink-950/15",
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    active
                      ? "bg-emerald-600 text-white"
                      : "bg-ink-950/[0.05] text-ink-500",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="flex-1">
                  <span className="block text-[12.5px] font-bold text-ink-950">
                    {method.title}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] leading-relaxed text-ink-400">
                    {method.description}
                  </span>
                </span>
                <span
                  className={cn(
                    "mt-1 inline-flex h-4 w-4 items-center justify-center rounded-full border",
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-ink-950/20",
                  )}
                >
                  {active ? <Check className="h-2.5 w-2.5" /> : null}
                </span>
              </button>
            );
          })}
        </div>
        <FieldError message={state.errors?.budgetMethod?.[0]} />

        <div className="rounded-2xl bg-cream-100/80 p-3.5 text-[11px] text-ink-500">
          With this choice, your daily budget is{" "}
          <strong className="text-ink-900">{formatINR(preview.daily)}</strong> across{" "}
          {preview.divisor} days.
        </div>

        <div className="flex justify-between">
          <Button type="button" variant="ghost" size="md" onClick={() => setStep(1)}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <Button type="button" variant="primary" size="md" onClick={() => setStep(3)}>
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>

      <section className={step === 3 ? "space-y-5" : "hidden"}>
        <div>
          <p className="eyebrow text-emerald-700">Step 3 · Optional extras</p>
          <h2 className="mt-2 text-[24px] font-extrabold tracking-[-0.04em] text-ink-950">
            Make it yours
          </h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-400">
            Add a bank label and choose whether reminders can reach you. Both are
            optional.
          </p>
        </div>

        <div className="rounded-2xl border border-ink-950/[0.07] bg-white/60 p-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-ink-950/[0.05] text-ink-600">
              <Landmark className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[12px] font-bold text-ink-950">Bank account (optional)</p>
              <p className="text-[10px] text-ink-400">
                Only the last four digits are stored.
              </p>
            </div>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor="bankName">Account name</Label>
              <Input id="bankName" name="bankName" placeholder="Salary account" />
              <FieldError message={state.errors?.bankName?.[0]} />
            </div>
            <div>
              <Label htmlFor="bankInstitution">Bank</Label>
              <Input
                id="bankInstitution"
                name="bankInstitution"
                placeholder="HDFC Bank"
              />
              <FieldError message={state.errors?.bankInstitution?.[0]} />
            </div>
            <div>
              <Label htmlFor="bankLast4">Last 4 digits</Label>
              <Input
                id="bankLast4"
                name="bankLast4"
                inputMode="numeric"
                maxLength={4}
                placeholder="4821"
              />
              <FieldError message={state.errors?.bankLast4?.[0]} />
            </div>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[9.5px] text-ink-300">
            <Building2 className="h-3 w-3" />
            Never enter net-banking passwords, UPI PINs, OTPs or card PINs.
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-ink-950/[0.07] bg-white/60 p-3.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <BellRing className="h-4 w-4" />
          </span>
          <span className="flex-1">
            <span className="block text-[12px] font-bold text-ink-950">
              Send me reminders
            </span>
            <span className="mt-0.5 block text-[10.5px] leading-relaxed text-ink-400">
              Morning budget, nightly recap and budget alerts. You can change every
              channel later.
            </span>
          </span>
          <input
            type="checkbox"
            name="notificationConsent"
            defaultChecked
            className="mt-1 h-4 w-4 rounded border-ink-950/20 text-emerald-600 focus:ring-emerald-500"
          />
        </label>

        <div className="rounded-2xl bg-ink-950 p-4 text-cream-50">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-emerald-400">
            Your daily budget
          </p>
          <p className="tabular mt-1.5 text-[26px] font-extrabold tracking-[-0.04em]">
            {formatINR(preview.daily)}
          </p>
          <p className="mt-0.5 text-[10px] text-ink-300">
            {formatINR(preview.spendable)} spendable ÷ {preview.divisor} days ·{" "}
            {formatINR(preview.savings)} saved
          </p>
        </div>

        <FormMessage status={state.status} message={state.message} />

        <div className="flex justify-between">
          <Button type="button" variant="ghost" size="md" onClick={() => setStep(2)}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <SubmitButton variant="emerald" size="md" pendingText="Building your plan…">
            Open my dashboard <ArrowRight className="h-4 w-4" />
          </SubmitButton>
        </div>
      </section>
    </form>
  );
}
