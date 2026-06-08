import { Hono } from "hono";
import { serve } from "@hono/node-server";
import Database from "better-sqlite3";
import { getDb } from "./db/connection.js";
import { migrate } from "./db/migrate.js";
import { setupFtsTriggers } from "./db/query.js";
import { createMcpServer } from "./mcp.js";
import { createUiRoutes } from "./ui/routes.js";
import { initLogger, getLogger } from "./logger/index.js";

export interface ServerOptions {
  port: number;
  dbPath: string;
  logLevel: string;
  logDir: string;
}

export function startServer(options: ServerOptions): void {
  initLogger(options.logLevel, options.logDir);
  const log = getLogger();
  log.info({ pid: process.pid, port: options.port }, "Daemon starting");

  const db = getDb(options.dbPath);
  migrate(db);
  setupFtsTriggers(db);
  log.info({ dbPath: options.dbPath }, "Database initialized");

  const mcpServer = createMcpServer(db);
  const uiApp = createUiRoutes(db);

  const app = new Hono();

  // MCP endpoint via stdio transport — agents connect through child_process spawn
  // For HTTP-based MCP, we'll route to stdio in a separate process
  // In daemon mode, the MCP server is embedded via the /mcp endpoint
  app.post("/mcp", async (c) => {
    // Return basic info about connected agents
    return c.json({ name: "wukong", version: "0.1.0", tools: ["session_start", "session_summary", "session_handoff", "knowledge_save", "knowledge_search", "knowledge_get", "knowledge_list", "knowledge_update", "knowledge_delete", "knowledge_sync_status", "message_send", "message_poll", "message_mark_read"] });
  });

  app.route("/", uiApp);

  log.info("Daemon ready. Web UI: http://localhost:" + options.port);

  serve({
    fetch: app.fetch,
    port: options.port,
    hostname: "127.0.0.1",
  });
}
