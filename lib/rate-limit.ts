import "server-only";

import { getDb } from "@/lib/db";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * A database-backed fixed-window limiter. It survives server restarts and works
 * across serverless instances that share the same database.
 */
export function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const db = getDb();
  const now = Date.now();
  const windowStart = now - windowMs;
  const transaction = db.transaction(() => {
    db.prepare(
      `INSERT INTO rate_limits (key, window_start, count)
       VALUES (?, ?, 1)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE
           WHEN rate_limits.window_start < ? THEN 1
           ELSE rate_limits.count + 1
         END,
         window_start = CASE
           WHEN rate_limits.window_start < ? THEN ?
           ELSE rate_limits.window_start
         END`,
    ).run(key, now, windowStart, windowStart, now);
    return db
      .prepare("SELECT window_start, count FROM rate_limits WHERE key = ?")
      .get(key) as { window_start: number; count: number };
  });
  const row = transaction();
  const allowed = row.count <= limit;
  const resetAt = row.window_start + windowMs;
  return {
    allowed,
    remaining: Math.max(0, limit - row.count),
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
  };
}

export function clearRateLimit(key: string): void {
  getDb().prepare("DELETE FROM rate_limits WHERE key = ?").run(key);
}

export function rateLimitKey(scope: string, identifier: string): string {
  return `${scope}:${identifier.toLowerCase().trim()}`;
}
