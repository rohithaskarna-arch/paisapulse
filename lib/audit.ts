import "server-only";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { nowIso } from "@/lib/date";

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
}

export async function requestMeta(): Promise<RequestMeta> {
  const store = await headers();
  const forwarded = store.get("x-forwarded-for");
  return {
    ip: forwarded?.split(",")[0]?.trim() ?? store.get("x-real-ip") ?? null,
    userAgent: store.get("user-agent"),
  };
}

export function writeAudit(
  userId: string | null,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown> = {},
  meta?: RequestMeta,
): void {
  try {
    getDb()
      .prepare(
        `INSERT INTO audit_logs (
           id, user_id, action, entity_type, entity_id, metadata,
           ip, user_agent, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        randomUUID(),
        userId,
        action,
        entityType,
        entityId,
        JSON.stringify(metadata),
        meta?.ip ?? null,
        meta?.userAgent ?? null,
        nowIso(),
      );
  } catch (error) {
    console.error("audit_log_failed", error);
  }
}
