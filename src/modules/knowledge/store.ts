import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getLogger } from "../../logger/index.js";
import { parseKnowledgeFilename } from "./parser.js";
import type { KnowledgeEntry, KnowledgeFormat, KnowledgeSearchResult } from "../../shared/types.js";

function sha256(filePath: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

export function saveKnowledge(
  db: Database.Database,
  project: string,
  projectRoot: string,
  name: string,
  sourceSession: string,
  content?: string,
  filePath?: string,
): { id: number; path: string } {
  const log = getLogger();
  const parsed = parseKnowledgeFilename(name);

  const subdir = path.join(projectRoot, "knowledge", parsed.format);
  if (!fs.existsSync(subdir)) {
    fs.mkdirSync(subdir, { recursive: true });
  }

  const destPath = path.join(subdir, name);
  const relativePath = path.relative(projectRoot, destPath).replace(/\\/g, "/");

  if (content) {
    fs.writeFileSync(destPath, content, "utf-8");
  } else if (filePath && fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, destPath);
  } else {
    throw new Error("Either content or filePath must be provided");
  }

  const checksum = sha256(destPath);
  const stat = fs.statSync(destPath);

  const stmt = db.prepare(`
    INSERT INTO knowledge_index (project, path, name, format, saved_at, task, purpose, source_session, file_size, checksum)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    project,
    relativePath,
    name,
    parsed.format,
    parsed.saved_at,
    parsed.task,
    parsed.purpose,
    sourceSession,
    stat.size,
    checksum,
  );

  log.info({ path: relativePath, format: parsed.format, fileSize: stat.size }, "Knowledge saved");

  return { id: Number(result.lastInsertRowid), path: relativePath };
}

export function searchKnowledge(
  db: Database.Database,
  project: string,
  query: string,
  format?: KnowledgeFormat,
  tags?: string[],
): KnowledgeSearchResult[] {
  let sql = `
    SELECT ki.id, ki.name, ki.path, ki.format, ki.description, ki.saved_at, ki.tags
    FROM knowledge_index ki
    JOIN knowledge_fts kf ON ki.id = kf.rowid
    WHERE ki.project = ? AND ki.enable = 1 AND knowledge_fts MATCH ?
  `;

  const params: unknown[] = [project, query];

  if (format) {
    sql += " AND ki.format = ?";
    params.push(format);
  }

  if (tags && tags.length > 0) {
    const tagConditions = tags.map(() => "ki.tags LIKE ?").join(" OR ");
    sql += ` AND (${tagConditions})`;
    for (const tag of tags) {
      params.push(`%${tag}%`);
    }
  }

  sql += " ORDER BY ki.saved_at DESC LIMIT 50";

  return db.prepare(sql).all(...params) as KnowledgeSearchResult[];
}

export function getKnowledge(db: Database.Database, id: number): KnowledgeEntry | undefined {
  return db.prepare("SELECT * FROM knowledge_index WHERE id = ?").get(id) as
    | KnowledgeEntry
    | undefined;
}

export function listKnowledge(
  db: Database.Database,
  project: string,
  format?: KnowledgeFormat,
  enable?: number,
  remote?: number,
  tags?: string[],
): KnowledgeEntry[] {
  let sql = "SELECT * FROM knowledge_index WHERE project = ?";
  const params: unknown[] = [project];

  if (format !== undefined) {
    sql += " AND format = ?";
    params.push(format);
  }
  if (enable !== undefined) {
    sql += " AND enable = ?";
    params.push(enable);
  }
  if (remote !== undefined) {
    sql += " AND remote = ?";
    params.push(remote);
  }
  if (tags && tags.length > 0) {
    const tagConditions = tags.map(() => "tags LIKE ?").join(" OR ");
    sql += ` AND (${tagConditions})`;
    for (const tag of tags) {
      params.push(`%${tag}%`);
    }
  }

  sql += " ORDER BY saved_at DESC";

  return db.prepare(sql).all(...params) as KnowledgeEntry[];
}

export function updateKnowledge(
  db: Database.Database,
  id: number,
  updates: { description?: string; tags?: string; enable?: number },
): void {
  const fields: string[] = [];
  const params: unknown[] = [];

  if (updates.description !== undefined) {
    fields.push("description = ?");
    params.push(updates.description);
  }
  if (updates.tags !== undefined) {
    fields.push("tags = ?");
    params.push(updates.tags);
  }
  if (updates.enable !== undefined) {
    fields.push("enable = ?");
    params.push(updates.enable);
  }

  if (fields.length === 0) return;

  fields.push("updated_at = datetime('now')");
  params.push(id);

  db.prepare(`UPDATE knowledge_index SET ${fields.join(", ")} WHERE id = ?`).run(...params);
}

export function softDeleteKnowledge(db: Database.Database, id: number): void {
  db.prepare("UPDATE knowledge_index SET enable = 0, updated_at = datetime('now') WHERE id = ?").run(
    id,
  );
}

export function getSyncStatus(
  db: Database.Database,
  project: string,
): { total: number; synced: number; pending: number } {
  const row = db
    .prepare(
      `
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN remote = 1 THEN 1 ELSE 0 END) as synced,
      SUM(CASE WHEN remote = 0 THEN 1 ELSE 0 END) as pending
    FROM knowledge_index WHERE project = ? AND enable = 1
  `,
    )
    .get(project) as { total: number; synced: number; pending: number };
  return row;
}

export function syncKnowledge(db: Database.Database, project: string): number {
  const rows = db
    .prepare("SELECT id FROM knowledge_index WHERE project = ? AND remote = 0 AND enable = 1")
    .all(project) as { id: number }[];

  const ids = rows.map((r) => r.id);
  if (ids.length === 0) return 0;

  const placeholders = ids.map(() => "?").join(",");
  const result = db
    .prepare(
      `UPDATE knowledge_index SET remote = 1, updated_at = datetime('now') WHERE id IN (${placeholders})`,
    )
    .run(...ids);

  const log = getLogger();
  log.info({ count: result.changes }, "Knowledge synced to remote");

  return result.changes;
}
