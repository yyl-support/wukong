import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import Database from "better-sqlite3";
import { registerKnowledgeTools } from "./modules/knowledge/tools.js";
import { registerSessionTools } from "./modules/session/tools.js";
import { registerMessageTools } from "./modules/message/tools.js";

export function createMcpServer(db: Database.Database): McpServer {
  const server = new McpServer({
    name: "wukong",
    version: "0.1.0",
  });

  registerSessionTools(server, db);
  registerKnowledgeTools(server, db);
  registerMessageTools(server, db);

  return server;
}
