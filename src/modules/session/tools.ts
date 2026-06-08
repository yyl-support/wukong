import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type Database from "better-sqlite3";
import { z } from "zod";
import { completeSession, generateHandoffDoc, getSession, startSession } from "./store.js";

export function registerSessionTools(server: McpServer, db: Database.Database): void {
  server.tool(
    "session_start",
    "Start a new agent session",
    {
      project: z.string(),
      agent: z.string(),
    },
    async ({ project, agent }) => {
      const result = startSession(db, project, agent);
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
      };
    },
  );

  server.tool(
    "session_summary",
    "Get session summary including decisions and pending tasks",
    { sessionId: z.string() },
    async ({ sessionId }) => {
      const session = getSession(db, sessionId);
      if (!session) {
        return {
          content: [{ type: "text", text: JSON.stringify({ error: "Session not found" }) }],
        };
      }
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              summary: session.summary,
              decisions: session.decisions ? JSON.parse(session.decisions) : [],
              pendingTasks: session.pending_tasks ? JSON.parse(session.pending_tasks) : [],
            }),
          },
        ],
      };
    },
  );

  server.tool(
    "session_handoff",
    "Complete session and generate handoff document",
    {
      sessionId: z.string(),
      summary: z.string().optional(),
    },
    async ({ sessionId, summary }) => {
      const session = getSession(db, sessionId);
      if (!session) {
        return {
          content: [{ type: "text", text: JSON.stringify({ error: "Session not found" }) }],
        };
      }
      const finalSummary = summary ?? session.summary ?? "No summary provided";
      completeSession(db, sessionId, finalSummary);
      const handoffDoc = generateHandoffDoc(db, sessionId);
      return {
        content: [{ type: "text", text: handoffDoc }],
      };
    },
  );
}
