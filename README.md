# wukong

本地 agent 记忆系统 / Local agent memory system for multi-agent communication.

[English](#english) | [中文](#中文)

---

## English

### Quick Start

```bash
pnpm install
pnpm build
wk start          # Start daemon
wk ui             # Open Web UI
```

### Features

- **Session Memory**: Track agent sessions, decisions, pending tasks
- **Knowledge Base**: File-based knowledge storage with SQLite index + FTS5 search
- **Message Bus**: Cross-agent messaging with polling
- **Web UI**: HTMx + Pico.css dashboard for real-time monitoring

### Commands

| Command     | Description                    |
|-------------|--------------------------------|
| `wk start`  | Start the daemon (foreground)  |
| `wk stop`   | Stop the daemon                |
| `wk ui`     | Open Web UI in browser         |
| `wk status` | Show daemon status             |
| `wk init`   | Initialize project directories |
| `wk config` | Print config file path         |
| `wk mcp`    | Start in MCP mode              |
| `wk sync`   | Sync knowledge to remote (WIP) |

### Project Structure

```
knowledge/{doc,picture,md,other}/  — knowledge files
skill/                              — agent skill definitions
log/                                — daemon logs
scripts/                            — automation scripts
```

### MCP Tools

Configure in your agent's MCP settings:

```json
{
  "mcpServers": {
    "wk": { "command": "npx", "args": ["wk", "mcp"] }
  }
}
```

Available tools: `session_start`, `session_summary`, `session_handoff`, `knowledge_save`, `knowledge_search`, `knowledge_get`, `knowledge_list`, `knowledge_update`, `knowledge_delete`, `knowledge_sync_status`, `message_send`, `message_poll`, `message_mark_read`

---

## 中文

### 快速开始

```bash
pnpm install
pnpm build
wk start          # 启动守护进程
wk ui             # 打开 Web 界面
```

### 功能特性

- **会话记忆**：追踪 agent 会话、决策、待办任务
- **知识库**：基于文件的知识存储，使用 SQLite 索引 + FTS5 全文搜索
- **消息总线**：跨 agent 消息通信，支持轮询
- **Web 界面**：基于 HTMx + Pico.css 的实时监控仪表盘

### 命令列表

| 命令        | 说明                    |
|------------|------------------------|
| `wk start` | 启动守护进程（前台运行）    |
| `wk stop`  | 停止守护进程              |
| `wk ui`    | 在浏览器中打开 Web 界面    |
| `wk status`| 查看守护进程状态           |
| `wk init`  | 初始化项目目录结构         |
| `wk config`| 输出配置文件路径           |
| `wk mcp`   | 以 MCP 模式启动           |
| `wk sync`  | 同步知识到远程仓库（开发中） |

### 目录结构

```
knowledge/{doc,picture,md,other}/  — 知识文件
skill/                              — agent 技能定义
log/                                — 守护进程日志
scripts/                            — 自动化脚本
```

### MCP 工具

在 agent 的 MCP 配置中添加：

```json
{
  "mcpServers": {
    "wk": { "command": "npx", "args": ["wk", "mcp"] }
  }
}
```

可用工具：`session_start`、`session_summary`、`session_handoff`、`knowledge_save`、`knowledge_search`、`knowledge_get`、`knowledge_list`、`knowledge_update`、`knowledge_delete`、`knowledge_sync_status`、`message_send`、`message_poll`、`message_mark_read`
