import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'journal.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

declare global {
  // eslint-disable-next-line no-var
  var __db: Database.Database | undefined;
}

function getDb(): Database.Database {
  if (!global.__db) {
    global.__db = new Database(DB_PATH);
    global.__db.pragma('journal_mode = WAL');
    global.__db.pragma('foreign_keys = ON');
    global.__db.pragma('busy_timeout = 5000');

    global.__db.exec(`
      CREATE TABLE IF NOT EXISTS trades (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        instrument TEXT NOT NULL,
        direction TEXT NOT NULL CHECK(direction IN ('Long', 'Short')),
        entry_price REAL NOT NULL,
        exit_price REAL NOT NULL,
        stop_loss REAL,
        contracts INTEGER NOT NULL DEFAULT 1,
        tick_value REAL NOT NULL DEFAULT 12.5,
        pnl REAL NOT NULL DEFAULT 0,
        r_multiple REAL,
        date TEXT NOT NULL,
        entry_time TEXT,
        exit_time TEXT,
        session TEXT NOT NULL DEFAULT 'NY' CHECK(session IN ('NY', 'London', 'Asia', 'Other')),
        status TEXT NOT NULL DEFAULT 'Breakeven' CHECK(status IN ('Win', 'Loss', 'Breakeven')),
        strategy TEXT,
        notes TEXT,
        setup_tags TEXT,
        emotional_state TEXT CHECK(emotional_state IN ('Calm', 'Anxious', 'Overconfident', 'Distracted', 'Focused')),
        followed_plan INTEGER NOT NULL DEFAULT 0,
        mistakes TEXT,
        screenshot_path TEXT,
        commission REAL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        name TEXT NOT NULL,
        description TEXT,
        category TEXT DEFAULT 'General',
        active INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS trade_rules (
        trade_id INTEGER NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
        rule_id INTEGER NOT NULL REFERENCES rules(id) ON DELETE CASCADE,
        followed INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (trade_id, rule_id)
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        date TEXT NOT NULL UNIQUE,
        pre_market_notes TEXT,
        post_market_notes TEXT,
        market_conditions TEXT,
        mental_state TEXT CHECK(mental_state IN ('Excellent', 'Good', 'Neutral', 'Poor', 'Terrible')),
        followed_routine INTEGER NOT NULL DEFAULT 0,
        grade TEXT CHECK(grade IN ('A', 'B', 'C', 'D', 'F'))
      );
    `);

    // Migrate existing DB: add columns if missing
    const tradeColumns = (global.__db.prepare("PRAGMA table_info(trades)").all() as { name: string }[]).map(c => c.name);
    if (!tradeColumns.includes('stop_loss')) global.__db.exec("ALTER TABLE trades ADD COLUMN stop_loss REAL");
    if (!tradeColumns.includes('entry_time')) global.__db.exec("ALTER TABLE trades ADD COLUMN entry_time TEXT");
    if (!tradeColumns.includes('exit_time')) global.__db.exec("ALTER TABLE trades ADD COLUMN exit_time TEXT");
    if (!tradeColumns.includes('strategy')) global.__db.exec("ALTER TABLE trades ADD COLUMN strategy TEXT");
    if (!tradeColumns.includes('commission')) global.__db.exec("ALTER TABLE trades ADD COLUMN commission REAL DEFAULT 0");
  }
  return global.__db;
}

const db = getDb();

export type Trade = {
  id: number;
  created_at: string;
  instrument: string;
  direction: 'Long' | 'Short';
  entry_price: number;
  exit_price: number;
  stop_loss: number | null;
  contracts: number;
  tick_value: number;
  pnl: number;
  r_multiple: number | null;
  date: string;
  entry_time: string | null;
  exit_time: string | null;
  session: 'NY' | 'London' | 'Asia' | 'Other';
  status: 'Win' | 'Loss' | 'Breakeven';
  strategy: string | null;
  notes: string | null;
  setup_tags: string | null;
  emotional_state: 'Calm' | 'Anxious' | 'Overconfident' | 'Distracted' | 'Focused' | null;
  followed_plan: number;
  mistakes: string | null;
  screenshot_path: string | null;
  commission: number | null;
};

export type Rule = {
  id: number;
  created_at: string;
  name: string;
  description: string | null;
  category: string;
  active: number;
};

export type TradeRule = {
  trade_id: number;
  rule_id: number;
  followed: number;
};

export type Session = {
  id: number;
  created_at: string;
  date: string;
  pre_market_notes: string | null;
  post_market_notes: string | null;
  market_conditions: string | null;
  mental_state: 'Excellent' | 'Good' | 'Neutral' | 'Poor' | 'Terrible' | null;
  followed_routine: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F' | null;
};

export default db;
