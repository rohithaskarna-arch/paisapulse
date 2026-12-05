import type { Metadata } from "next";
import {
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  Fingerprint,
  KeyRound,
  Laptop,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  getActiveSessions,
  getCurrentSessionId,
  requireOnboardedUser,
} from "@/lib/auth";
import { getBankAccounts } from "@/lib/finance";
import { getAccountAggregatorStatus } from "@/lib/account-aggregator";
import { getDb } from "@/lib/db";
import { formatDateIST, formatDateTimeIST } from "@/lib/date";
import { formatINR } from "@/lib/money";
import {
  removeBankAccountAction,
  revokeOtherSessionsAction,
} from "@/app/actions/settings";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import {
  AddBankAccountForm,
  ChangePasswordForm,
  DeleteAccountForm,
  ProfileForm,
} from "@/components/settings/settings-forms";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile & settings" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

interface ConsentRow {
  consent_type: string;
  granted: number;
  version: string;
  updated_at: string;
}

const consentLabels: Record<string, string> = {
  data_processing: "Core data processing",
  notifications: "Notifications & reminders",
  account_aggregator: "Account Aggregator (future)",
};

function describeAgent(userAgent: string | null): string {
  if (!userAgent) return "Unknown device";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Safari\//.test(userAgent)
        ? "Safari"
        : /Firefox\//.test(userAgent)
          ? "Firefox"
          : "Browser";
  const platform = /iPhone|iPad/.test(userAgent)
    ? "iOS"
    : /Android/.test(userAgent)
      ? "Android"
      : /Mac OS X/.test(userAgent)
        ? "macOS"
        : /Windows/.test(userAgent)
          ? "Windows"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "device";
  return `${browser} on ${platform}`;
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const accounts = getBankAccounts(user.id);
  const sessions = getActiveSessions(user.id);
  const currentSessionId = await getCurrentSessionId();
  const aa = getAccountAggregatorStatus();
  const consents = getDb()
    .prepare(
      `SELECT consent_type, granted, version, updated_at
       FROM user_consents WHERE user_id = ? ORDER BY consent_type`,
    )
    .all(user.id) as ConsentRow[];
  const accountRemoved = first(params.accountRemoved) === "1";
  const sessionsRevoked = first(params.sessionsRevoked) === "1";

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-emerald-700">Your space</p>
          <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
            Profile & settings
          </h1>
          <p className="mt-1 text-[14px] text-ink-500">
            Your plan, accounts, security and the data you’ve trusted us with.
          </p>
        </div>
        <a
          href="/api/account/export"
          className={buttonClasses({ variant: "secondary", size: "md" })}
          download
        >
          <Download className="h-4 w-4" /> Export my data
        </a>
      </div>

      {user.isDemo ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-amber-500/15 bg-amber-50/80 px-4 py-3 text-[12px] text-amber-700">
          <span className="inline-flex h-5 items-center rounded-md bg-amber-500/15 px-2 text-[10px] font-extrabold uppercase tracking-[0.12em]">
            Demo
          </span>
          <span className="font-semibold">This is a sample account.</span>
          <span className="text-amber-600/80">
            Changes you make here are real for this session but the account can be
            reset by the operator.
          </span>
        </div>
      ) : null}

      {accountRemoved ? (
        <div className="rounded-2xl border border-emerald-500/15 bg-emerald-50 px-4 py-3 text-[12px] font-medium text-emerald-700">
          Bank account removed. Transactions that used it are still safe.
        </div>
      ) : null}
      {sessionsRevoked ? (
        <div className="rounded-2xl border border-emerald-500/15 bg-emerald-50 px-4 py-3 text-[12px] font-medium text-emerald-700">
          Other sessions were signed out. This device stays signed in.
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                Profile & budget plan
              </h2>
              <p className="mt-0.5 text-[11.5px] text-ink-400">
                These numbers drive your daily budget.
              </p>
            </div>
            <Badge tone="emerald">
              <ShieldCheck className="h-3 w-3" />
              {formatINR(user.profile.monthly_income_paise)} income
            </Badge>
          </div>
          <div className="mt-5">
            <ProfileForm name={user.name} profile={user.profile} />
          </div>
        </section>

        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                  Bank accounts
                </h2>
                <p className="mt-0.5 text-[11.5px] text-ink-400">
                  Only the last four digits are stored.
                </p>
              </div>
              <AddBankAccountForm />
            </div>
            <div className="mt-4 space-y-2.5">
              {accounts.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-ink-950/10 px-4 py-6 text-center text-[11.5px] text-ink-400">
                  No accounts yet. Add one to label your transactions.
                </p>
              ) : (
                accounts.map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center gap-3 rounded-2xl border border-ink-950/[0.06] bg-white/60 p-3"
                  >
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-950/[0.05] text-ink-600">
                      {account.account_type === "credit_card" ? (
                        <CreditCard className="h-4 w-4" />
                      ) : account.account_type === "wallet" ? (
                        <Smartphone className="h-4 w-4" />
                      ) : (
                        <Building2 className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[12px] font-bold text-ink-950">
                          {account.name}
                        </p>
                        {account.is_primary === 1 ? (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-emerald-700">
                            Primary
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[10px] text-ink-400">
                        {account.institution} ·{" "}
                        {account.account_type.replace("_", " ")} ·••••{" "}
                        {account.last4 ?? "----"}
                      </p>
                    </div>
                    <form action={removeBankAccountAction}>
                      <input type="hidden" name="id" value={account.id} />
                      <button
                        type="submit"
                        className="rounded-lg p-1.5 text-ink-300 transition hover:bg-coral-50 hover:text-coral-600"
                        aria-label={`Remove ${account.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-500">
                <Fingerprint className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[14px] font-bold text-ink-950">
                  Account Aggregator
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
                  {aa.configured
                    ? "Credentials detected. Implement the partner adapter to start consent-based bank sync."
                    : "Not connected. Automatic bank sync requires an RBI-regulated Account Aggregator and an FIU agreement."}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone={aa.configured ? "emerald" : "neutral"}>
                {aa.configured ? "Configured" : "Disabled by design"}
              </Badge>
              <span className="text-[10px] text-ink-400">
                Manual entry + CSV work today.
              </span>
            </div>
            {!aa.configured ? (
              <p className="mt-3 rounded-xl bg-cream-100/80 px-3 py-2 text-[9.5px] leading-relaxed text-ink-400">
                Required when you’re ready: {aa.requiredEnv.join(", ")}. PaisaPulse
                will never ask for banking passwords, UPI PINs or OTPs.
              </p>
            ) : null}
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                Security
              </h2>
              <p className="mt-0.5 text-[11.5px] text-ink-400">
                Change your password and review signed-in devices.
              </p>
            </div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <LockKeyhole className="h-4 w-4" />
            </span>
          </div>

          <div className="mt-5">
            <ChangePasswordForm />
          </div>

          <div className="mt-6 border-t border-ink-950/[0.06] pt-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[13px] font-bold text-ink-950">
                  Signed-in devices
                </h3>
                <p className="mt-0.5 text-[10.5px] text-ink-400">
                  {sessions.length} active session
                  {sessions.length === 1 ? "" : "s"} · 30-day expiry
                </p>
              </div>
              <form action={revokeOtherSessionsAction}>
                <button
                  type="submit"
                  className={buttonClasses({ variant: "ghost", size: "sm" })}
                >
                  <KeyRound className="h-3.5 w-3.5" /> Sign out others
                </button>
              </form>
            </div>
            <div className="mt-3 space-y-2">
              {sessions.map((session) => {
                const current = session.id === currentSessionId;
                return (
                  <div
                    key={session.id}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border p-3",
                      current
                        ? "border-emerald-500/15 bg-emerald-50/40"
                        : "border-ink-950/[0.06] bg-white/60",
                    )}
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-ink-500">
                      <Laptop className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[11.5px] font-bold text-ink-950">
                          {describeAgent(session.user_agent)}
                        </p>
                        {current ? (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-emerald-700">
                            This device
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[9.5px] text-ink-400">
                        {session.ip ?? "IP hidden"} · last seen{" "}
                        {formatDateTimeIST(session.last_seen_at)}
                      </p>
                    </div>
                    <span className="shrink-0 text-[9px] text-ink-300">
                      since {formatDateIST(session.created_at.slice(0, 10), "d MMM")}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                  Your data
                </h2>
                <p className="mt-0.5 text-[11.5px] text-ink-400">
                  Consent, exports and deletion.
                </p>
              </div>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-ink-950/[0.05] text-ink-600">
                <Banknote className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-4 space-y-2">
              {consents.map((consent) => (
                <div
                  key={consent.consent_type}
                  className="flex items-center justify-between rounded-xl border border-ink-950/[0.06] bg-white/60 px-3 py-2.5"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-ink-700">
                      {consentLabels[consent.consent_type] ?? consent.consent_type}
                    </p>
                    <p className="text-[9px] text-ink-400">
                      Version {consent.version} ·{" "}
                      {formatDateIST(consent.updated_at.slice(0, 10), "d MMM yyyy")}
                    </p>
                  </div>
                  <Badge tone={consent.granted ? "emerald" : "neutral"}>
                    {consent.granted ? "Granted" : "Off"}
                  </Badge>
                </div>
              ))}
            </div>

            <a
              href="/api/account/export"
              download
              className="mt-4 flex items-center justify-between rounded-2xl border border-ink-950/[0.06] bg-white/60 px-3.5 py-3 transition hover:bg-ink-950/[0.02]"
            >
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Download className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-[11.5px] font-bold text-ink-950">
                    Download everything
                  </p>
                  <p className="text-[9.5px] text-ink-400">
                    JSON · transactions, budgets, recaps
                  </p>
                </div>
              </div>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </a>

            <p className="mt-3 text-[9.5px] leading-relaxed text-ink-400">
              Exports never include passwords or session tokens. Audit logs record
              sensitive actions without storing banking secrets.
            </p>
          </div>

          <div className="rounded-3xl border border-coral-500/20 bg-white/70 p-5 shadow-card sm:p-6">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-coral-50 text-coral-600">
                <Wallet className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[14px] font-bold text-ink-950">Danger zone</h2>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
                  Deleting your account removes every transaction, budget, recap
                  and session permanently.
                </p>
              </div>
            </div>
            <div className="mt-4">
              <DeleteAccountForm />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
