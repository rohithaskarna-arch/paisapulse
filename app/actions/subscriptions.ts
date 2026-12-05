"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOnboardedUser } from "@/lib/auth";
import { requestMeta, writeAudit } from "@/lib/audit";
import { detectSubscriptions, setSubscriptionStatus } from "@/lib/subscriptions";
import { createNotification } from "@/lib/notifications";
import type { SubscriptionRow } from "@/lib/types";

export async function scanSubscriptionsAction(): Promise<void> {
  const user = await requireOnboardedUser();
  const result = detectSubscriptions(user.id, { persist: true });
  writeAudit(user.id, "subscriptions.scanned", "subscription", null, {
    detected: result.detected,
  }, await requestMeta());
  if (result.detected > 0) {
    createNotification(user.id, {
      type: "subscription_scan",
      title: "Recurring payments refreshed",
      body: `We found ${result.detected} recurring payment${result.detected === 1 ? "" : "s"} in your transactions. Only merchants with at least two matching charges are included.`,
      dedupeKey: `subscription-scan:${user.id}:${new Date().toISOString().slice(0, 10)}`,
    });
  }
  revalidatePath("/subscriptions");
  revalidatePath("/dashboard");
  redirect(`/subscriptions?scanned=${result.detected}`);
}

export async function updateSubscriptionStatusAction(
  formData: FormData,
): Promise<void> {
  const user = await requireOnboardedUser();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as SubscriptionRow["status"];
  if (!id || !["active", "forgotten", "cancelled"].includes(status)) {
    redirect("/subscriptions");
  }
  setSubscriptionStatus(user.id, id, status);
  writeAudit(user.id, "subscription.status_changed", "subscription", id, {
    status,
  }, await requestMeta());
  revalidatePath("/subscriptions");
  revalidatePath("/dashboard");
  redirect(`/subscriptions?updated=1`);
}
