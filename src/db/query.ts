import Database from "better-sqlite3";

export function setupFtsTriggers(db: Database.Database): void {
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS ki_ai AFTER INSERT ON knowledge_index BEGIN
      INSERT INTO knowledge_fts(rowid, name, task, purpose, description, tags)
      VALUES (new.id, new.name, new.task, new.purpose, new.description, new.tags);
    END;

    CREATE TRIGGER IF NOT EXISTS ki_ad AFTER DELETE ON knowledge_index BEGIN
      INSERT INTO knowledge_fts(knowledge_fts, rowid, name, task, purpose, description, tags)
      VALUES ('delete', old.id, old.name, old.task, old.purpose, old.description, old.tags);
    END;

    CREATE TRIGGER IF NOT EXISTS ki_au AFTER UPDATE ON knowledge_index BEGIN
      INSERT INTO knowledge_fts(knowledge_fts, rowid, name, task, purpose, description, tags)
      VALUES ('delete', old.id, old.name, old.task, old.purpose, old.description, old.tags);
      INSERT INTO knowledge_fts(rowid, name, task, purpose, description, tags)
      VALUES (new.id, new.name, new.task, new.purpose, new.description, new.tags);
    END;
  `);
}
