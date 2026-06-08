import { describe, it, expect } from "vitest";
import { parseKnowledgeFilename } from "../src/modules/knowledge/parser.js";

describe("parseKnowledgeFilename", () => {
  it("parses valid filename with date, task, and purpose", () => {
    const result = parseKnowledgeFilename("2026-06-08-api-redesign-架构评审意见.md");
    expect(result).toEqual({
      saved_at: "2026-06-08",
      task: "api-redesign",
      purpose: "架构评审意见",
      format: "md",
    });
  });

  it("parses filename with underscores in task", () => {
    const result = parseKnowledgeFilename("2026-06-07-bugfix_502-根因分析图.png");
    expect(result).toEqual({
      saved_at: "2026-06-07",
      task: "bugfix_502",
      purpose: "根因分析图",
      format: "picture",
    });
  });

  it("throws on invalid filename format", () => {
    expect(() => parseKnowledgeFilename("invalid-name.md")).toThrow();
  });

  it("parses doc format", () => {
    const result = parseKnowledgeFilename("2026-01-01-deploy-发布计划.pdf");
    expect(result.format).toBe("doc");
  });
});
