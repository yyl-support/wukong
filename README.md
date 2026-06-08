# wukong

Local agent memory system for multi-agent communication.

## Quick Start

```bash
pnpm install
pnpm build
wk start          # Start daemon
wk ui             # Open Web UI
```

## Features

- **Session Memory**: Track agent sessions, decisions, pending tasks
- **Knowledge Base**: File-based knowledge storage with SQLite index + FTS5 search
- **Message Bus**: Cross-agent messaging with polling
- **Web UI**: HTMx + Pico.css dashboard for real-time monitoring

## Project Structure

```
knowledge/{doc,picture,md,other}/  — knowledge files
skill/                              — agent skill definitions
log/                                — daemon logs
scripts/                            — automation scripts
```

## MCP Tools

Configure in your agent's MCP settings:

```json
{
  "mcpServers": {
    "wk": { "command": "npx", "args": ["wk", "mcp"] }
  }
}
```

Available tools: `session_start`, `session_summary`, `session_handoff`, `knowledge_save`, `knowledge_search`, `knowledge_get`, `knowledge_list`, `knowledge_update`, `knowledge_delete`, `knowledge_sync_status`, `message_send`, `message_poll`, `message_mark_read`
