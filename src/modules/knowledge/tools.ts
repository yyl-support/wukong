import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import Database from "better-sqlite3";
import {
  saveKnowledge,
  searchKnowledge,
  getKnowledge,
  listKnowledge,
  updateKnowledge,
  softDeleteKnowledge,
  getSyncStatus,
} from "./store.js";

export function registerKnowledgeTools(server: McpServer, db: Database.Database): void {
  server.tool(
    "knowledge_save",
    "Save a knowledge file to the project knowledge base",
    {
      project: z.string().describe("Project name"),
      name: z.string().describe("Filename: yyyy-mm-dd-task-purpose.ext"),
      format: z.enum(["doc", "picture", "md", "other"]).optional(),
      content: z.string().optional().describe("File content (text)"),
      filePath: z.string().optional().describe("Path to existing file to copy"),
      projectRoot: z.string().describe("Project root directory"),
      sessionId: z.string().optional(),
    },
    async ({ project, name, content, filePath, projectRoot, sessionId }) => {
      const result = saveKnowledge(
        db,
        project,
        projectRoot,
        name,
        sessionId ?? "unknown",
        content,
        filePath,
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
      };
    },
  );

  server.tool(
    "knowledge_search",
    "Search knowledge base using FTS5 full-text search",
    {
      project: z.string(),
      query: z.string(),
      format: z.enum(["doc", "picture", "md", "other"]).optional(),
      tags: z.array(z.string()).optional(),
    },
    async ({ project, query, format, tags }) => {
      const results = searchKnowledge(db, project, query, format, tags);
      return {
        content: [{ type: "text", text: JSON.stringify(results) }],
      };
    },
  );

  server.tool(
    "knowledge_get",
    "Get a single knowledge entry by ID",
    { id: z.number() },
    async ({ id }) => {
      const entry = getKnowledge(db, id);
      return {
        content: [{ type: "text", text: JSON.stringify(entry ?? { error: "not found" }) }],
      };
    },
  );

  server.tool(
    "knowledge_list",
    "List knowledge entries with optional filters",
    {
      project: z.string(),
      format: z.enum(["doc", "picture", "md", "other"]).optional(),
      enable: z.number().optional(),
      remote: z.number().optional(),
      tags: z.array(z.string()).optional(),
    },
    async ({ project, format, enable, remote, tags }) => {
      const results = listKnowledge(db, project, format, enable, remote, tags);
      return {
        content: [{ type: "text", text: JSON.stringify(results) }],
      };
    },
  );

  server.tool(
    "knowledge_update",
    "Update knowledge entry metadata",
    {
      id: z.number(),
      description: z.string().optional(),
      tags: z.string().optional(),
      enable: z.number().optional(),
    },
    async ({ id, description, tags, enable }) => {
      updateKnowledge(db, id, { description, tags, enable });
      return {
        content: [{ type: "text", text: JSON.stringify({ ok: true }) }],
      };
    },
  );

  server.tool(
    "knowledge_delete",
    "Soft-delete a knowledge entry (sets enable=0)",
    { id: z.number() },
    async ({ id }) => {
      softDeleteKnowledge(db, id);
      return {
        content: [{ type: "text", text: JSON.stringify({ ok: true }) }],
      };
    },
  );

  server.tool(
    "knowledge_sync_status",
    "Get knowledge sync status for a project",
    { project: z.string() },
    async ({ project }) => {
      const status = getSyncStatus(db, project);
      return {
        content: [{ type: "text", text: JSON.stringify(status) }],
      };
    },
  );
}
