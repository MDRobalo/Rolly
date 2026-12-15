import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { openDb } from "../../server/db.js";

const columns = (db) => db.prepare("PRAGMA table_info(reports)").all().map((c) => c.name);

describe("openDb", () => {
  it("heeft de melder-kolommen in een nieuwe database", () => {
    const cols = columns(openDb());
    expect(cols).toContain("reporter_email");
    expect(cols).toContain("reporter_name");
  });

  it("voegt de melder-kolommen toe aan een bestaande, oudere database en behoudt de meldingen", () => {
    const dir = mkdtempSync(join(tmpdir(), "rolly-"));
    const file = join(dir, "old.db");
    try {
      const old = new DatabaseSync(file);
      old.exec(`
        CREATE TABLE users (id TEXT PRIMARY KEY, google_sub TEXT NOT NULL UNIQUE, email TEXT NOT NULL, name TEXT, created_at TEXT NOT NULL);
        CREATE TABLE reports (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, category TEXT NOT NULL, context TEXT, message TEXT NOT NULL, photo BLOB, photo_mime TEXT, created_at TEXT NOT NULL);
        INSERT INTO reports VALUES ('MEL-OLD1','u1','Schade',NULL,'oud',NULL,NULL,'2026-01-01');
      `);
      old.close();

      const db = openDb(file);
      expect(columns(db)).toEqual(expect.arrayContaining(["reporter_email", "reporter_name"]));
      expect(db.prepare("SELECT id, reporter_email FROM reports").get()).toEqual({ id: "MEL-OLD1", reporter_email: null });
      db.close();
      openDb(file).close(); // tweede keer openen mag niet falen
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
