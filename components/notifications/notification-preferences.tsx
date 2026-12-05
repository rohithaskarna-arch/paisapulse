"use client";

import { useActionState } from "react";
import { Clock, Mail, MoonStar, Send, Sun } from "lucide-react";
import {
  sendTestEmailAction,
  updateNotificationPreferencesAction,
} from "@/app/actions/notifications";
import { initialActionState } from "@/lib/action-state";
import { FieldError, FormMessage, Input, Label } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PreferencesRow } from "@/lib/types";

function SwitchRow({
  name,
  label,
  description,
  defaultChecked,
  icon: Icon,
  tone = "emerald",
}: {
  name: string;
  label: string;
  description: string;
  defaultChecked: boolean;
  icon: typeof Sun;
  tone?: "emerald" | "amber" | "violet";
}) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-100 text-violet-500",
  };
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-ink-950/[0.06] bg-white/60 p-3.5 transition hover:border-ink-950/10">
      <span
        className={cn(
          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
          tones[tone],
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-bold text-ink-950">{label}</span>
        <span className="mt-0.5 block text-[10.5px] leading-relaxed text-ink-400">
          {description}
        </span>
      </span>
      <span className="relative mt-1 inline-flex h-5 w-9 shrink-0 items-center">
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          className="peer sr-only"
        />
        <span className="h-5 w-9 rounded-full bg-ink-950/15 transition peer-checked:bg-emerald-500" />
        <span className="absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition peer-checked:translate-x-4" />
      </span>
    </label>
  );
}

export function NotificationPreferences({
  preferences,
}: {
  preferences: PreferencesRow;
}) {
  const [state, formAction] = useActionState(
    updateNotificationPreferencesAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <SwitchRow
          name="morningBudgetEnabled"
          label="Morning budget"
          description="A short note with today’s spending budget."
          defaultChecked={preferences.morning_budget_enabled === 1}
          icon={Sun}
          tone="amber"
        />
        <SwitchRow
          name="nightlyReportEnabled"
          label="Nightly recap"
          description="The signature end-of-day reflection."
          defaultChecked={preferences.nightly_report_enabled === 1}
          icon={MoonStar}
          tone="violet"
        />
        <SwitchRow
          name="weeklyReportEnabled"
          label="Weekly report"
          description="Your week in money, every Sunday evening."
          defaultChecked={preferences.weekly_report_enabled === 1}
          icon={Clock}
        />
        <SwitchRow
          name="monthlyReportEnabled"
          label="Monthly report"
          description="The bigger picture at the end of each month."
          defaultChecked={preferences.monthly_report_enabled === 1}
          icon={Clock}
        />
        <SwitchRow
          name="budgetAlertsEnabled"
          label="Budget alerts"
          description="A gentle heads-up at 70%, 90% and 100% of a budget."
          defaultChecked={preferences.budget_alerts_enabled === 1}
          icon={Sun}
          tone="amber"
        />
        <SwitchRow
          name="emailEnabled"
          label="Email copies"
          description="Send recaps and alerts to your inbox as well."
          defaultChecked={preferences.email_enabled === 1}
          icon={Mail}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-ink-950/[0.06] bg-white/60 p-3.5">
          <Label htmlFor="morningTime">Morning time</Label>
          <Input
            id="morningTime"
            name="morningTime"
            type="time"
            defaultValue={preferences.morning_time}
            required
          />
          <FieldError message={state.errors?.morningTime?.[0]} />
        </div>
        <div className="rounded-2xl border border-ink-950/[0.06] bg-white/60 p-3.5">
          <Label htmlFor="nightlyTime">Nightly recap time</Label>
          <Input
            id="nightlyTime"
            name="nightlyTime"
            type="time"
            defaultValue={preferences.nightly_time}
            required
          />
          <FieldError message={state.errors?.nightlyTime?.[0]} />
        </div>
        <div className="rounded-2xl border border-ink-950/[0.06] bg-white/60 p-3.5">
          <Label htmlFor="quietHoursStart">Quiet hours start</Label>
          <Input
            id="quietHoursStart"
            name="quietHoursStart"
            type="time"
            defaultValue={preferences.quiet_hours_start}
            required
          />
          <FieldError message={state.errors?.quietHoursStart?.[0]} />
        </div>
        <div className="rounded-2xl border border-ink-950/[0.06] bg-white/60 p-3.5">
          <Label htmlFor="quietHoursEnd">Quiet hours end</Label>
          <Input
            id="quietHoursEnd"
            name="quietHoursEnd"
            type="time"
            defaultValue={preferences.quiet_hours_end}
            required
          />
          <FieldError message={state.errors?.quietHoursEnd?.[0]} />
        </div>
      </div>

      <p className="text-[10.5px] leading-relaxed text-ink-400">
        Times are in IST. Push notifications are paused during quiet hours; in-app
        notifications are always available.
      </p>

      <FormMessage status={state.status} message={state.message} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton variant="primary" size="md">
          Save preferences
        </SubmitButton>
        <span className="text-[10.5px] text-ink-400">
          You can change these any time.
        </span>
      </div>
    </form>
  );
}

export function EmailTestButton() {
  const [state, formAction] = useActionState(
    sendTestEmailAction,
    initialActionState,
  );
  return (
    <form action={formAction} className="space-y-2">
      <button type="submit" className={buttonClasses({ variant: "secondary", size: "sm" })}>
        <Send className="h-3.5 w-3.5" /> Send test email
      </button>
      <FormMessage status={state.status} message={state.message} />
    </form>
  );
}
