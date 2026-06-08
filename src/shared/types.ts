// === Knowledge ===

export type KnowledgeFormat = "doc" | "picture" | "md" | "other";

export interface KnowledgeEntry {
  id: number;
  project: string;
  path: string;
  name: string;
  format: KnowledgeFormat;
  saved_at: string;
  task: string | null;
  purpose: string | null;
  description: string | null;
  tags: string | null;
  enable: number;
  remote: number;
  source_session: string | null;
  file_size: number | null;
  checksum: string | null;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeSearchResult {
  id: number;
  name: string;
  path: string;
  format: KnowledgeFormat;
  description: string | null;
  saved_at: string;
  tags: string | null;
}

// === Session ===

export type SessionStatus = "active" | "completed";

export interface Decision {
  decision: string;
  reason: string;
  time: string;
}

export interface PendingTask {
  task: string;
  status: string;
}

export interface Session {
  id: string;
  project: string;
  agent: string;
  status: SessionStatus;
  summary: string | null;
  decisions: string | null;
  pending_tasks: string | null;
  created_at: string;
  updated_at: string;
}

// === Message ===

export type MessageType = "info" | "task" | "question" | "result" | "handoff";

export interface Message {
  id: number;
  project: string;
  from_agent: string;
  to_agent: string | null;
  type: MessageType;
  content: string;
  is_read: number;
  created_at: string;
}

// === Config ===

export interface WukongConfig {
  port: number;
  python: { enabled: boolean };
  database: { globalPath: string };
  ui: { theme: string };
  log: { level: string; dir: string; retentionDays: number };
  git: { remote: string; branch: string; autoSync: boolean };
}
