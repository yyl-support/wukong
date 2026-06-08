import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type Database from "better-sqlite3";
import { z } from "zod";
import { markRead, pollMessages, sendMessage } from "./store.js";

export function registerMessageTools(server: McpServer, db: Database.Database): void {
  server.tool(
    "message_send",
    "Send a message to another agent or broadcast",
    {
      project: z.string(),
      toAgent: z.string().optional(),
      type: z.enum(["info", "task", "question", "result", "handoff"]).default("info"),
      content: z.string(),
    },
    async ({ project, toAgent, type, content }) => {
      const result = sendMessage(db, project, "current", type, content, toAgent);
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
      };
    },
  );

  server.tool(
    "message_poll",
    "Poll unread messages for an agent",
    {
      project: z.string(),
      agent: z.string(),
    },
    async ({ project, agent }) => {
      const messages = pollMessages(db, project, agent);
      return {
        content: [{ type: "text", text: JSON.stringify(messages) }],
      };
    },
  );

  server.tool(
    "message_mark_read",
    "Mark messages as read",
    { ids: z.array(z.number()) },
    async ({ ids }) => {
      markRead(db, ids);
      return {
        content: [{ type: "text", text: JSON.stringify({ ok: true }) }],
      };
    },
  );
}
