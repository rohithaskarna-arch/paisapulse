import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { SCHEMA_SQL } from "../lib/schema";
import { SYSTEM_CATEGORIES } from "../lib/categories";
import { seedDemoData } from "../lib/seed";

export function databasePath(): string {
  const configured = process.env.DATABASE_PATH ?? "./data/paisapulse.db";
  return path.isAbsolute(configured)
    ? configured
    : path.join(process.cwd(), configured);
}

export function openDatabase(): Database.Database {
  const file = databasePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  return db;
}

export function seedSystemCategories(db: Database.Database): void {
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

export function prepareAndSeed(force = false): {
  file: string;
  seeded: boolean;
} {
  const db = openDatabase();
  try {
    seedSystemCategories(db);
    const result = seedDemoData(db, { force });
    return { file: databasePath(), seeded: result.seeded };
  } finally {
    db.close();
  }
}
