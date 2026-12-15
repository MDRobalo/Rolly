import { DatabaseSync } from "node:sqlite";

// Opent (of maakt) de SQLite-database en zorgt voor het schema.
export function openDb(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      google_sub TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      name TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      wagon_type TEXT NOT NULL,
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      seconds INTEGER NOT NULL,
      cost_cents INTEGER NOT NULL,
      photo BLOB,
      photo_mime TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      context TEXT,
      message TEXT NOT NULL,
      photo BLOB,
      photo_mime TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS trips_user ON trips(user_id, created_at);
    CREATE INDEX IF NOT EXISTS reports_user ON reports(user_id, created_at);
  `);
  // Oudere databases hadden nog geen gegevens van de melder bij een melding.
  const cols = db.prepare("PRAGMA table_info(reports)").all().map((c) => c.name);
  if (!cols.includes("reporter_email")) db.exec("ALTER TABLE reports ADD COLUMN reporter_email TEXT");
  if (!cols.includes("reporter_name")) db.exec("ALTER TABLE reports ADD COLUMN reporter_name TEXT");
  return db;
}
