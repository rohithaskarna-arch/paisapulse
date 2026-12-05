import "server-only";

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { SCHEMA_SQL } from "@/lib/schema";
import { SYSTEM_CATEGORIES } from "@/lib/categories";
import { seedDemoData } from "@/lib/seed";

type DatabaseInstance = Database.Database;

const globalForDb = globalThis as unknown as {
  paisapulseDb?: DatabaseInstance;
};

function databasePath(): string {
  const configured = process.env.DATABASE_PATH ?? "./data/paisapulse.db";
  return path.isAbsolute(configured)
    ? configured
    : path.join(process.cwd(), configured);
}

function seedSystemCategories(db: DatabaseInstance) {
  const insert = db.prepare(`
    INSERT INTO categories (id, user_id, slug, name, icon, color, kind, sort_order, is_system, created_at)
    VALUES (@id, NULL, @slug, @name, @icon, @color, @kind, @sortOrder, 1, @createdAt)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      icon = excluded.icon,
      color = excluded.color,
      kind = excluded.kind,
      sort_order = excluded.sort_order
  `);
  const createdAt = new Date().toISOString();
  const transaction = db.transaction(() => {
    for (const category of SYSTEM_CATEGORIES) {
      insert.run({ ...category, createdAt });
    }
  });
  transaction();
}

export function getDb(): DatabaseInstance {
  if (globalForDb.paisapulseDb) return globalForDb.paisapulseDb;

  const file = databasePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });

  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.pragma("synchronous = NORMAL");
  db.exec(SCHEMA_SQL);
  seedSystemCategories(db);

  const shouldSeed =
    process.env.SEED_DEMO === "true" ||
    (process.env.NODE_ENV !== "production" && process.env.SEED_DEMO !== "false");
  if (shouldSeed) {
    const demo = db
      .prepare("SELECT id FROM users WHERE email = ? LIMIT 1")
      .get("demo@paisapulse.in");
    if (!demo) {
      seedDemoData(db, { force: false });
    }
  }

  globalForDb.paisapulseDb = db;
  return db;
}

export function closeDb(): void {
  if (globalForDb.paisapulseDb) {
    globalForDb.paisapulseDb.close();
    globalForDb.paisapulseDb = undefined;
  }
}

export function getOne<T>(sql: string, ...params: unknown[]): T | undefined {
  return getDb().prepare(sql).get(...params) as T | undefined;
}

export function getAll<T>(sql: string, ...params: unknown[]): T[] {
  return getDb().prepare(sql).all(...params) as T[];
}

export function run(sql: string, ...params: unknown[]): Database.RunResult {
  return getDb().prepare(sql).run(...params);
}

export function transaction<T>(fn: (db: DatabaseInstance) => T): T {
  const db = getDb();
  return db.transaction(fn)(db);
}
