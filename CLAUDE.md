# CLAUDE.md

This project is wukong — a local agent memory system for multi-agent communication.

## Usage

- `pnpm dev` — build + watch (tsup)
- `pnpm build` — production build (tsup, outputs to `dist/`)
- `pnpm test` — run tests (vitest)
- `pnpm test:watch` — run tests in watch mode
- `pnpm lint` — lint check (biome, checks `src/`)
- `pnpm format` — format code (biome, writes `src/`)
- `wk start` — start daemon
- `wk ui` — open Web UI

## Tech Stack

- **Runtime**: Node.js >= 18, ESM
- **Language**: TypeScript (strict mode, target ES2022)
- **Build**: tsup (bundles `src/cli.ts` → `dist/cli.js`, emits CJS shim + DTS)
- **Lint/Format**: Biome (space indent, 100 line width)
- **Test**: Vitest
- **Web Framework**: Hono (HTTP server + routing)
- **Database**: better-sqlite3 (SQLite with FTS5 for full-text search)
- **MCP SDK**: @modelcontextprotocol/sdk (agent tool integration)
- **Logging**: pino + pino-pretty
- **Validation**: zod

## Architecture

```
src/
├── cli.ts          # CLI entry point, daemon lifecycle (start/stop/status/init/mcp/sync)
├── server.ts       # HTTP server boot, Hono app setup, DB init
├── mcp.ts          # MCP server factory, registers all module tools
├── db/             # Database layer
│   ├── connection.ts  # SQLite connection singleton
│   ├── migrate.ts     # Schema migrations
│   └── query.ts       # FTS5 triggers + query helpers
├── modules/        # Feature modules (each has tools.ts + core logic)
│   ├── session/    # Agent session tracking
│   ├── knowledge/  # Knowledge base CRUD + search
│   └── message/    # Cross-agent message bus
├── ui/             # Web UI
│   ├── routes.ts   # Hono route handlers (HTMx endpoints)
│   ├── templates/  # HTML templates
│   └── public/     # Static assets
├── logger/         # Logging setup (pino)
│   └── index.ts
└── shared/         # Shared types
    └── types.ts
```

## Config

Default config written to `~/.wk/config.json` on first run:

```json
{
  "port": 51820,
  "python": { "enabled": false },
  "database": { "globalPath": "~/.wk/global.db" },
  "ui": { "theme": "auto" },
  "log": { "level": "info", "dir": "./log", "retentionDays": 30 },
  "git": { "remote": "origin", "branch": "main", "autoSync": false }
}
```

## Key Conventions

- All source is ESM (`"type": "module"` in package.json), use `.js` extensions in imports
- Database accessed via singleton from `db/connection.ts` — never create new connections
- Each module under `modules/` exposes a `tools.ts` that registers MCP tools with a `McpServer`
- UI uses HTMx for server-driven interactivity, templates under `ui/templates/`
- No classes — plain functions and modules throughout
- Logging always via `getLogger()` from `logger/index.ts`, never `console.log` in library code
