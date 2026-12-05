import type { Metadata } from "next";
import {
  Bell,
  BellRing,
  CalendarDays,
  CalendarRange,
  CheckCheck,
  Clock3,
  Inbox,
  Mail,
  MoonStar,
  Sparkles,
  Sun,
} from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import {
  getNotifications,
  getUnreadNotificationCount,
} from "@/lib/notifications";
import {
  countPushSubscriptions,
  getPushConfig,
} from "@/lib/push";
import {
  markAllReadAction,
  markReadAction,
  previewNightlyAction,
} from "@/app/actions/notifications";
import { formatDateTimeIST, formatDateIST, todayIST } from "@/lib/date";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import {
  EmailTestButton,
  NotificationPreferences,
} from "@/components/notifications/notification-preferences";
import { PushToggle } from "@/components/notifications/push-toggle";
import { cn } from "@/lib/utils";
import type { NotificationRow } from "@/lib/types";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

const typeMeta: Record<
  string,
  { icon: typeof Bell; label: string; tone: string }
> = {
  nightly_report: {
    icon: MoonStar,
    label: "Nightly recap",
    tone: "bg-amber-50 text-amber-600",
  },
  morning_budget: {
    icon: Sun,
    label: "Morning budget",
    tone: "bg-amber-50 text-amber-600",
  },
  weekly_report: {
    icon: CalendarRange,
    label: "Weekly report",
    tone: "bg-violet-100 text-violet-500",
  },
  monthly_report: {
    icon: CalendarDays,
    label: "Monthly report",
    tone: "bg-violet-100 text-violet-500",
  },
  budget_alert: {
    icon: BellRing,
    label: "Budget alert",
    tone: "bg-coral-50 text-coral-600",
  },
  welcome: {
    icon: Sparkles,
    label: "Welcome",
    tone: "bg-emerald-50 text-emerald-700",
  },
};

function NotificationItem({ notification }: { notification: NotificationRow }) {
  const meta = typeMeta[notification.type] ?? {
    icon: Bell,
    label: "Update",
    tone: "bg-ink-950/[0.05] text-ink-500",
  };
  const Icon = meta.icon;
  const unread = !notification.read_at;
  return (
    <article
      className={cn(
        "relative flex gap-3 rounded-2xl border p-3.5 transition sm:p-4",
        unread
          ? "border-emerald-500/15 bg-emerald-50/40"
          : "border-ink-950/[0.06] bg-white/60",
      )}
    >
      <span
        className={cn(
          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
          meta.tone,
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[12.5px] font-bold text-ink-950">{notification.title}</p>
          {unread ? (
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-label="Unread" />
          ) : null}
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink-300">
            {meta.label}
          </span>
        </div>
        <p className="mt-1.5 whitespace-pre-line text-[11.5px] leading-relaxed text-ink-600">
          {notification.body}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9.5px] text-ink-300">
          <span className="inline-flex items-center gap-1">
            <Clock3 className="h-3 w-3" />
            {formatDateTimeIST(notification.created_at)}
          </span>
          <span className="inline-flex items-center gap-1 capitalize">
            <Inbox className="h-3 w-3" />
            {notification.channel.replace("_", " ")}
          </span>
          {notification.read_at ? (
            <span className="inline-flex items-center gap-1">
              <CheckCheck className="h-3 w-3" />
              Read
            </span>
          ) : null}
        </div>
      </div>
      {unread ? (
        <form action={markReadAction} className="shrink-0">
          <input type="hidden" name="id" value={notification.id} />
          <button
            type="submit"
            className="rounded-lg px-2 py-1 text-[9.5px] font-bold text-emerald-700 transition hover:bg-emerald-500/10"
          >
            Mark read
          </button>
        </form>
      ) : null}
    </article>
  );
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const notifications = getNotifications(user.id, 60);
  const unread = getUnreadNotificationCount(user.id);
  const pushConfig = getPushConfig();
  const pushSubscribed = countPushSubscriptions(user.id) > 0;
  const nightlyCreated = first(params.nightly) === "1";
  const allRead = first(params.allRead) === "1";

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-emerald-700">Stay gently informed</p>
          <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.045em] text-ink-950 sm:text-[34px]">
            Notifications
          </h1>
          <p className="mt-1 text-[14px] text-ink-500">
            {unread > 0
              ? `${unread} unread update${unread === 1 ? "" : "s"} — no urgency, just awareness.`
              : "You’re all caught up. Your recaps and alerts will appear here."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form action={previewNightlyAction}>
            <button
              type="submit"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              <MoonStar className="h-4 w-4" /> Preview tonight’s recap
            </button>
          </form>
          {unread > 0 ? (
            <form action={markAllReadAction}>
              <button
                type="submit"
                className={buttonClasses({ variant: "ghost", size: "md" })}
              >
                <CheckCheck className="h-4 w-4" /> Mark all read
              </button>
            </form>
          ) : null}
        </div>
      </div>

      {nightlyCreated ? (
        <div className="rounded-2xl border border-emerald-500/15 bg-emerald-50 px-4 py-3 text-[12px] font-medium text-emerald-700">
          Tonight’s recap for {formatDateIST(todayIST(), "d MMMM")} has been added
          below. You can also read it on the Nightly reports page.
        </div>
      ) : null}
      {allRead ? (
        <div className="rounded-2xl border border-emerald-500/15 bg-emerald-50 px-4 py-3 text-[12px] font-medium text-emerald-700">
          All notifications marked as read.
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
                Inbox
              </h2>
              <p className="mt-0.5 text-[11.5px] text-ink-400">
                Recaps, budget nudges and a few friendly notes.
              </p>
            </div>
            <Badge tone={unread > 0 ? "emerald" : "neutral"}>
              {unread > 0 ? `${unread} unread` : "All read"}
            </Badge>
          </div>
          <div className="mt-4 space-y-2.5">
            {notifications.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Nothing here yet"
                description="Once you log a few expenses, your nightly recap and budget alerts will start arriving here."
              />
            ) : (
              notifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                />
              ))
            )}
          </div>
        </section>

        <div className="space-y-5 lg:col-span-5">
          <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
              On this device
            </h2>
            <p className="mt-0.5 text-[11.5px] text-ink-400">
              Real Web Push, only when you ask for it.
            </p>
            <div className="mt-4 space-y-3">
              <PushToggle
                configured={pushConfig.configured}
                publicKey={pushConfig.publicKey}
                initiallySubscribed={pushSubscribed}
              />
              <div className="rounded-2xl border border-ink-950/[0.06] bg-white/60 p-3.5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-bold text-ink-950">Email delivery</p>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-ink-400">
                      {user.preferences.email_enabled
                        ? "Email copies are enabled. Add Resend credentials on the server to deliver them."
                        : "Turn on email copies in preferences below."}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <EmailTestButton />
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-ink-950/[0.07] bg-white/80 p-5 shadow-card backdrop-blur-sm sm:p-6">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink-950">
              Preferences
            </h2>
            <p className="mt-0.5 text-[11.5px] text-ink-400">
              Choose what reaches you, and when.
            </p>
            <div className="mt-4">
              <NotificationPreferences preferences={user.preferences} />
            </div>
          </section>
        </div>
      </div>

      <section className="flex flex-col gap-3 rounded-2xl border border-ink-950/[0.06] bg-white/50 p-4 text-[11px] leading-relaxed text-ink-400 sm:flex-row sm:items-center sm:justify-between">
        <p>
          PaisaPulse never sends marketing messages. These are your own money
          updates, generated from your own transactions.
        </p>
        <p className="shrink-0 font-semibold text-ink-500">Quiet hours respected</p>
      </section>
    </div>
  );
}
