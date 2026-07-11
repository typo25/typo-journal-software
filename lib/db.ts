import type { SQLiteDatabase } from 'expo-sqlite';
import ingredientDb from '@/data/ingredients.json';
import type { IngredientEntry } from '@/lib/ingredients';

export const DATABASE_NAME = 'ingredientiq.db';

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS avoid_list (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      term TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0,
      is_custom INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS scans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      product_name TEXT NOT NULL,
      image_uri TEXT,
      verdict TEXT NOT NULL,
      reasoning TEXT NOT NULL,
      fair_note TEXT,
      ingredients_json TEXT NOT NULL,
      calories INTEGER,
      logged INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS diary_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      scan_id INTEGER,
      description TEXT NOT NULL,
      calories INTEGER,
      weight REAL,
      created_at TEXT NOT NULL
    );
  `);

  const avoidEligible = (ingredientDb as IngredientEntry[]).filter(
    (i) => i.default_tier === 'avoid_eligible'
  );

  const existingCount = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM avoid_list'
  );

  if (!existingCount || existingCount.count === 0) {
    await db.withTransactionAsync(async () => {
      for (const ing of avoidEligible) {
        await db.runAsync(
          'INSERT OR IGNORE INTO avoid_list (term, category, enabled, is_custom) VALUES (?, ?, 0, 0)',
          [ing.name, ing.category]
        );
      }
    });
  }
}

export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value]
  );
}

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}
