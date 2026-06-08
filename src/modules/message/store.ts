import type Database from "better-sqlite3";
import { getLogger } from "../../logger/index.js";
import type { Message, MessageType } from "../../shared/types.js";

export function sendMessage(
  db: Database.Database,
  project: string,
  fromAgent: string,
  type: MessageType,
  content: string,
  toAgent?: string,
): { id: number } {
  const log = getLogger();
  const result = db
    .prepare(
      "INSERT INTO messages (project, from_agent, to_agent, type, content) VALUES (?, ?, ?, ?, ?)",
    )
    .run(project, fromAgent, toAgent ?? null, type, content);
  log.info({ from: fromAgent, to: toAgent ?? "broadcast", type }, "Message sent");
  return { id: Number(result.lastInsertRowid) };
}

export function pollMessages(db: Database.Database, project: string, agent: string): Message[] {
  return db
    .prepare(
      `
    SELECT * FROM messages
    WHERE project = ? AND (to_agent = ? OR to_agent IS NULL) AND is_read = 0
    ORDER BY created_at ASC
    LIMIT 100
  `,
    )
    .all(project, agent) as Message[];
}

export function markRead(db: Database.Database, ids: number[]): void {
  if (ids.length === 0) return;
  const placeholders = ids.map(() => "?").join(",");
  db.prepare(`UPDATE messages SET is_read = 1 WHERE id IN (${placeholders})`).run(...ids);
}
