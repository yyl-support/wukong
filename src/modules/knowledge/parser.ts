import type { KnowledgeFormat } from "../../shared/types.js";

const DOC_EXTS = new Set([".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx"]);
const PICTURE_EXTS = new Set([".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".bmp"]);
const MD_EXTS = new Set([".md", ".markdown"]);

function getFormat(ext: string): KnowledgeFormat {
  if (MD_EXTS.has(ext)) return "md";
  if (PICTURE_EXTS.has(ext)) return "picture";
  if (DOC_EXTS.has(ext)) return "doc";
  return "other";
}

export interface ParsedFilename {
  saved_at: string;
  task: string;
  purpose: string;
  format: KnowledgeFormat;
}

export function parseKnowledgeFilename(name: string): ParsedFilename {
  const dotIndex = name.lastIndexOf(".");
  if (dotIndex === -1) {
    throw new Error(`Invalid knowledge filename (no extension): ${name}`);
  }
  const ext = name.slice(dotIndex).toLowerCase();
  const base = name.slice(0, dotIndex);

  const parts = base.split("-");
  if (parts.length < 4) {
    throw new Error(
      `Invalid knowledge filename: ${name}. Expected format: yyyy-mm-dd-task-purpose.ext`,
    );
  }

  const saved_at = `${parts[0]}-${parts[1]}-${parts[2]}`;
  const rest = parts.slice(3);
  const purpose = rest[rest.length - 1];
  const task = rest.slice(0, -1).join("-");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(saved_at)) {
    throw new Error(`Invalid date in filename: ${name}`);
  }

  return { saved_at, task, purpose, format: getFormat(ext) };
}
