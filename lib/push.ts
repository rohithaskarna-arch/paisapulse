import "server-only";

import { randomUUID } from "node:crypto";
import { sendNotification, setVapidDetails } from "web-push";
import { getDb } from "@/lib/db";
import { nowIso, nowTimeIST } from "@/lib/date";

export interface PushConfig {
  configured: boolean;
  publicKey: string;
  subject: string;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

export interface PushSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export function getPushConfig(): PushConfig {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
  const privateKey = process.env.VAPID_PRIVATE_KEY ?? "";
  const subject = process.env.VAPID_SUBJECT ?? "mailto:hello@paisapulse.in";
  return {
    configured: Boolean(publicKey && privateKey),
    publicKey,
    subject,
  };
}

let vapidConfigured = false;

function ensureVapid(): boolean {
  const config = getPushConfig();
  if (!config.configured) return false;
  if (!vapidConfigured) {
    setVapidDetails(
      config.subject,
      config.publicKey,
      process.env.VAPID_PRIVATE_KEY as string,
    );
    vapidConfigured = true;
  }
  return true;
}

function inQuietHours(start: string, end: string, time: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) return false;
  if (start === end) return false;
  if (start < end) return time >= start && time < end;
  return time >= start || time < end;
}

export function savePushSubscription(
  userId: string,
  subscription: PushSubscriptionInput,
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO web_push_subscriptions (id, user_id, endpoint, p256dh, auth, created_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET
       user_id = excluded.user_id,
       p256dh = excluded.p256dh,
       auth = excluded.auth`,
  ).run(
    randomUUID(),
    userId,
    subscription.endpoint,
    subscription.p256dh,
    subscription.auth,
    nowIso(),
  );
  db.prepare(
    "UPDATE user_preferences SET push_enabled = 1, updated_at = ? WHERE user_id = ?",
  ).run(nowIso(), userId);
}

export function removePushSubscription(userId: string, endpoint: string): void {
  const db = getDb();
  db.prepare(
    "DELETE FROM web_push_subscriptions WHERE user_id = ? AND endpoint = ?",
  ).run(userId, endpoint);
  const remaining = db
    .prepare(
      "SELECT COUNT(*) AS count FROM web_push_subscriptions WHERE user_id = ?",
    )
    .get(userId) as { count: number };
  if (remaining.count === 0) {
    db.prepare(
      "UPDATE user_preferences SET push_enabled = 0, updated_at = ? WHERE user_id = ?",
    ).run(nowIso(), userId);
  }
}

export function countPushSubscriptions(userId: string): number {
  const row = getDb()
    .prepare(
      "SELECT COUNT(*) AS count FROM web_push_subscriptions WHERE user_id = ?",
    )
    .get(userId) as { count: number };
  return row.count;
}

interface StoredPushSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export async function sendPushToUser(
  userId: string,
  payload: PushPayload,
): Promise<{ sent: number; failed: number }> {
  if (!ensureVapid()) return { sent: 0, failed: 0 };
  const db = getDb();
  const subscriptions = db
    .prepare(
      `SELECT id, endpoint, p256dh, auth
       FROM web_push_subscriptions WHERE user_id = ?`,
    )
    .all(userId) as StoredPushSubscription[];

  let sent = 0;
  let failed = 0;
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          JSON.stringify({
            title: payload.title,
            body: payload.body,
            url: payload.url ?? "/notifications",
            tag: payload.tag,
          }),
          { TTL: 60 * 60 * 12 },
        );
        sent += 1;
      } catch (error) {
        failed += 1;
        const statusCode = (error as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          db.prepare("DELETE FROM web_push_subscriptions WHERE id = ?").run(
            subscription.id,
          );
        }
      }
    }),
  );
  return { sent, failed };
}

/**
 * Sends a push only when the user has opted in, has at least one browser
 * subscription, and is outside their quiet hours. Fire-and-forget: push delivery
 * must never block the in-app notification that is already written.
 */
export function maybeSendPush(userId: string, payload: PushPayload): void {
  if (!getPushConfig().configured) return;
  const db = getDb();
  const preferences = db
    .prepare(
      `SELECT push_enabled, quiet_hours_start, quiet_hours_end
       FROM user_preferences WHERE user_id = ?`,
    )
    .get(userId) as
    | { push_enabled: number; quiet_hours_start: string; quiet_hours_end: string }
    | undefined;
  if (!preferences || preferences.push_enabled !== 1) return;
  if (
    inQuietHours(
      preferences.quiet_hours_start,
      preferences.quiet_hours_end,
      nowTimeIST(),
    )
  ) {
    return;
  }
  void sendPushToUser(userId, payload).catch((error) => {
    console.error("push_send_failed", error);
  });
}
