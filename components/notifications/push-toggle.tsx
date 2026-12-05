"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BellRing, CheckCircle2, Loader2, Send, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Status =
  | "idle"
  | "working"
  | "subscribed"
  | "unsubscribed"
  | "unsupported"
  | "denied"
  | "error";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }
  return output;
}

export function PushToggle({
  configured,
  publicKey,
  initiallySubscribed,
}: {
  configured: boolean;
  publicKey: string;
  initiallySubscribed: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("idle");
  const [subscribed, setSubscribed] = useState(initiallySubscribed);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("unsupported");
    }
  }, []);

  async function enable() {
    setMessage(null);
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("unsupported");
      return;
    }
    setStatus("working");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("denied");
        setMessage(
          "Your browser blocked notifications. Allow them in site settings, then try again.",
        );
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
        }));

      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error ?? "Could not save the subscription.");
      }
      setSubscribed(true);
      setStatus("subscribed");
      setMessage("Browser notifications are on for this device.");
      router.refresh();
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not enable browser notifications.",
      );
    }
  }

  async function disable() {
    setMessage(null);
    setStatus("working");
    try {
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      setSubscribed(false);
      setStatus("unsubscribed");
      setMessage("Browser notifications are off for this device.");
      router.refresh();
    } catch {
      setStatus("error");
      setMessage("Could not turn off browser notifications. Please try again.");
    }
  }

  async function sendTest() {
    setMessage(null);
    setStatus("working");
    try {
      const response = await fetch("/api/push/test", { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Test failed.");
      setStatus("subscribed");
      setMessage("Test sent. Check your notification tray.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Test failed.");
    }
  }

  if (!configured) {
    return (
      <div className="rounded-2xl border border-ink-950/[0.07] bg-white/60 p-4">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-950/[0.05] text-ink-500">
            <ShieldAlert className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[12.5px] font-bold text-ink-950">
              Browser push isn’t configured
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
              Add <code className="rounded bg-ink-950/[0.05] px-1">NEXT_PUBLIC_VAPID_PUBLIC_KEY</code>,{" "}
              <code className="rounded bg-ink-950/[0.05] px-1">VAPID_PRIVATE_KEY</code> and{" "}
              <code className="rounded bg-ink-950/[0.05] px-1">VAPID_SUBJECT</code> to enable
              real device notifications. In-app notifications already work without it.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === "unsupported") {
    return (
      <div className="rounded-2xl border border-ink-950/[0.07] bg-white/60 p-4 text-[11.5px] leading-relaxed text-ink-400">
        This browser doesn’t support Web Push. On iPhone, add PaisaPulse to your Home
        Screen first, then enable notifications from the installed app.
      </div>
    );
  }

  const busy = status === "working";

  return (
    <div className="rounded-2xl border border-ink-950/[0.07] bg-white/60 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              subscribed
                ? "bg-emerald-50 text-emerald-700"
                : "bg-violet-100 text-violet-500",
            )}
          >
            {subscribed ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <BellRing className="h-4 w-4" />
            )}
          </span>
          <div>
            <p className="text-[12.5px] font-bold text-ink-950">
              {subscribed ? "Browser notifications are on" : "Get gentle nudges on this device"}
            </p>
            <p className="mt-1 max-w-md text-[11px] leading-relaxed text-ink-400">
              Daily budget reminders, your nightly recap and budget alerts — delivered
              through your browser, respecting quiet hours.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {subscribed ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={sendTest}
                disabled={busy}
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Send test
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={disable}
                disabled={busy}
              >
                Turn off
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="emerald"
              size="sm"
              onClick={enable}
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <BellRing className="h-3.5 w-3.5" />
              )}
              Enable
            </Button>
          )}
        </div>
      </div>
      {message ? (
        <p
          className={cn(
            "mt-3 text-[11px] font-medium",
            status === "error" || status === "denied"
              ? "text-coral-600"
              : "text-emerald-700",
          )}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
