#!/usr/bin/env node
import { startServer } from "./server.js";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execSync } from "node:child_process";

const CONFIG_DIR = path.join(os.homedir(), ".wk");
const CONFIG_PATH = path.join(CONFIG_DIR, "config.json");

function ensureConfig(): Record<string, unknown> {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
  if (!fs.existsSync(CONFIG_PATH)) {
    const defaults = {
      port: 51820,
      python: { enabled: false },
      database: { globalPath: path.join(CONFIG_DIR, "global.db") },
      ui: { theme: "auto" },
      log: { level: "info", dir: "./log", retentionDays: 30 },
      git: { remote: "origin", branch: "main", autoSync: false },
    };
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(defaults, null, 2));
    return defaults;
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8"));
}

function cmdStart(): void {
  const config = ensureConfig();
  startServer({
    port: config.port as number,
    dbPath: (config.database as Record<string, string>).globalPath,
    logLevel: (config.log as Record<string, string>).level,
    logDir: (config.log as Record<string, string>).dir,
  });
}

function cmdStop(): void {
  const pidPath = path.join(CONFIG_DIR, "daemon.pid");
  if (!fs.existsSync(pidPath)) {
    console.log("No daemon running");
    return;
  }
  const pid = Number(fs.readFileSync(pidPath, "utf-8"));
  try {
    process.kill(pid, "SIGTERM");
    fs.unlinkSync(pidPath);
    console.log("Daemon stopped");
  } catch {
    console.log("Daemon not found (stale PID file)");
    fs.unlinkSync(pidPath);
  }
}

function cmdUi(): void {
  const config = ensureConfig();
  const port = config.port as number;
  const url = `http://localhost:${port}`;
  try {
    if (process.platform === "darwin") execSync(`open ${url}`);
    else if (process.platform === "win32") execSync(`start ${url}`);
    else execSync(`xdg-open ${url}`);
  } catch {
    console.log(`Open ${url} in your browser`);
  }
}

function cmdStatus(): void {
  const config = ensureConfig();
  const pidPath = path.join(CONFIG_DIR, "daemon.pid");
  const running = fs.existsSync(pidPath);
  console.log(`Status: ${running ? "running" : "stopped"}`);
  console.log(`Port: ${config.port}`);
  console.log(`Config: ${CONFIG_PATH}`);
}

function cmdInit(): void {
  const cwd = process.cwd();
  const dirs = [
    "knowledge/doc",
    "knowledge/picture",
    "knowledge/md",
    "knowledge/other",
    "skill",
    "log",
    "scripts",
  ];
  for (const d of dirs) {
    const fullPath = path.join(cwd, d);
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`Created: ${fullPath}`);
  }
  console.log("Initialized wukong project structure");
}

function cmdSync(): void {
  console.log("Sync not yet implemented. Coming in a future version.");
}

function cmdMCP(): void {
  cmdStart();
}

function printHelp(): void {
  console.log(`wukong v0.1.0 — Local agent memory system

Usage: wk <command>

Commands:
  start        Start the daemon (foreground)
  start -d     Start the daemon (background) [TODO]
  stop         Stop the daemon
  ui           Open Web UI in browser
  status       Show daemon status
  sync         Sync knowledge to remote GitHub [TODO]
  config       Print config path
  init         Initialize project directory structure
  mcp          Start in MCP mode (for agent tools)
`);
}

const args = process.argv.slice(2);
const cmd = args[0];

switch (cmd) {
  case "start":
    cmdStart();
    break;
  case "stop":
    cmdStop();
    break;
  case "ui":
    cmdUi();
    break;
  case "status":
    cmdStatus();
    break;
  case "sync":
    cmdSync();
    break;
  case "config":
    console.log(CONFIG_PATH);
    break;
  case "init":
    cmdInit();
    break;
  case "mcp":
    cmdMCP();
    break;
  default:
    printHelp();
}
