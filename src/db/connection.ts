import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import { getLogger } from "../logger/index.js";

let db: Database.Database;

export function getDb(dbPath: string): Database.Database {
  if (db) return db;

  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");
  db.pragma("foreign_keys = ON");

  const log = getLogger();
  log.info({ dbPath }, "Database opened");

  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = undefined as unknown as Database.Database;
  }
}
