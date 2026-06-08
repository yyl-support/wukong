import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import { getLogger } from "../../logger/index.js";
import type { PendingTask, Session } from "../../shared/types.js";

export function startSession(
  db: Database.Database,
  project: string,
  agent: string,
): { sessionId: string } {
  const log = getLogger();
  const id = randomUUID();
  db.prepare("INSERT INTO sessions (id, project, agent, pending_tasks) VALUES (?, ?, ?, ?)").run(
    id,
    project,
    agent,
    JSON.stringify([]),
  );
  log.info({ sessionId: id, project, agent }, "Session started");
  return { sessionId: id };
}

export function getSession(db: Database.Database, sessionId: string): Session | undefined {
  return db.prepare("SELECT * FROM sessions WHERE id = ?").get(sessionId) as Session | undefined;
}

export function updateSessionSummary(
  db: Database.Database,
  sessionId: string,
  summary: string,
): void {
  db.prepare("UPDATE sessions SET summary = ?, updated_at = datetime('now') WHERE id = ?").run(
    summary,
    sessionId,
  );
}

export function addDecision(
  db: Database.Database,
  sessionId: string,
  decision: string,
  reason: string,
): void {
  const session = getSession(db, sessionId);
  if (!session) throw new Error(`Session ${sessionId} not found`);

  const decisions = session.decisions ? JSON.parse(session.decisions) : [];
  decisions.push({ decision, reason, time: new Date().toISOString() });

  db.prepare("UPDATE sessions SET decisions = ?, updated_at = datetime('now') WHERE id = ?").run(
    JSON.stringify(decisions),
    sessionId,
  );
}

export function updatePendingTasks(
  db: Database.Database,
  sessionId: string,
  tasks: PendingTask[],
): void {
  db.prepare(
    "UPDATE sessions SET pending_tasks = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(JSON.stringify(tasks), sessionId);
}

export function completeSession(db: Database.Database, sessionId: string, summary: string): void {
  const log = getLogger();
  db.prepare(
    "UPDATE sessions SET status = 'completed', summary = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(summary, sessionId);
  log.info({ sessionId }, "Session completed");
}

export function generateHandoffDoc(db: Database.Database, sessionId: string): string {
  const session = getSession(db, sessionId);
  if (!session) throw new Error(`Session ${sessionId} not found`);

  const lines: string[] = [
    `# Session Handoff: ${sessionId.slice(0, 8)}`,
    "",
    `- **Project**: ${session.project}`,
    `- **Agent**: ${session.agent}`,
    `- **Status**: ${session.status}`,
    `- **Created**: ${session.created_at}`,
    "",
  ];

  if (session.summary) {
    lines.push("## Summary", "", session.summary, "");
  }

  if (session.decisions) {
    const decisions = JSON.parse(session.decisions);
    lines.push("## Decisions", "");
    for (const d of decisions) {
      lines.push(`- **${d.decision}**: ${d.reason} (${d.time})`);
    }
    lines.push("");
  }

  if (session.pending_tasks) {
    const tasks = JSON.parse(session.pending_tasks) as PendingTask[];
    if (tasks.length > 0) {
      lines.push("## Pending Tasks", "");
      for (const t of tasks) {
        lines.push(`- [ ] ${t.task} (${t.status})`);
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}
