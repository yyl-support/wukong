import Database from "better-sqlite3";
import { getLogger } from "../logger/index.js";

export function migrate(db: Database.Database): void {
  const log = getLogger();

  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id            TEXT PRIMARY KEY,
      project       TEXT NOT NULL,
      agent         TEXT NOT NULL,
      status        TEXT DEFAULT 'active',
      summary       TEXT,
      decisions     TEXT,
      pending_tasks TEXT,
      created_at    TEXT DEFAULT (datetime('now')),
      updated_at    TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS knowledge_index (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      project         TEXT NOT NULL,
      path            TEXT NOT NULL UNIQUE,
      name            TEXT NOT NULL,
      format          TEXT NOT NULL,
      saved_at        TEXT NOT NULL,
      task            TEXT,
      purpose         TEXT,
      description     TEXT,
      summary         TEXT,
      tags            TEXT,
      enable          INTEGER DEFAULT 1,
      remote          INTEGER DEFAULT 0,
      source_session  TEXT,
      file_size       INTEGER,
      checksum        TEXT,
      created_at      TEXT DEFAULT (datetime('now')),
      updated_at      TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_ki_project ON knowledge_index(project);
    CREATE INDEX IF NOT EXISTS idx_ki_format ON knowledge_index(project, format);
    CREATE INDEX IF NOT EXISTS idx_ki_enable ON knowledge_index(project, enable);
    CREATE INDEX IF NOT EXISTS idx_ki_remote ON knowledge_index(project, remote);
    CREATE INDEX IF NOT EXISTS idx_ki_saved_at ON knowledge_index(project, saved_at);

    CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_fts USING fts5(
      name, task, purpose, description, tags,
      content=knowledge_index
    );

    CREATE TABLE IF NOT EXISTS messages (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      project     TEXT NOT NULL,
      from_agent  TEXT NOT NULL,
      to_agent    TEXT,
      type        TEXT DEFAULT 'info',
      content     TEXT NOT NULL,
      is_read     INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages(project, to_agent, is_read);

    CREATE TABLE IF NOT EXISTS agent_seq (
      project   TEXT NOT NULL PRIMARY KEY,
      last_seq  INTEGER DEFAULT 0
    );
  `);

  log.info("Database migration completed");
}
