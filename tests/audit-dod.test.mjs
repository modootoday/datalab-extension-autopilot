import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { auditGeneratedWorkspace } from "../skills/blog-autopilot-builder/scripts/audit-dod.mjs";

function createValidGeneratedWorkspace(ws) {
  const pRoot = join(ws, "plugins", "datalab-blog-autopilot");
  for (const d of [".claude-plugin", "hooks", "rules", "docs", "assets", "agents", "skills"]) {
    mkdirSync(join(pRoot, d), { recursive: true });
  }
  writeFileSync(
    join(pRoot, "plugin.json"),
    JSON.stringify({
      name: "datalab-blog-autopilot",
      version: "0.1.0",
      logo: "assets/logo.svg",
      suggestedPrompts: ["블로그 상태 확인", "주간 리포트 생성", "초안 검수"],
    }),
  );
  writeFileSync(join(pRoot, ".claude-plugin", "plugin.json"), JSON.stringify({ name: "datalab-blog-autopilot" }));
  writeFileSync(join(pRoot, "mcp_config.json"), JSON.stringify({ mcpServers: { runtime: { command: "node" } } }));
  writeFileSync(join(pRoot, "hooks.json"), JSON.stringify({ PreToolUse: [] }));
  writeFileSync(join(pRoot, "governance.json"), JSON.stringify({ schemaVersion: 1 }));
  writeFileSync(join(pRoot, "hooks", "policy-hook-entry.mjs"), "export {};\n");
  writeFileSync(join(pRoot, "rules", "AGENTS.md"), "# Agent Rules\n");
  writeFileSync(join(pRoot, "docs", "INSTALL_GUIDE.md"), "# Install\n");
  writeFileSync(join(pRoot, "docs", "TROUBLESHOOTING.md"), "# Troubleshooting\n");
  writeFileSync(join(pRoot, "docs", "ROLLBACK_GUIDE.md"), "# Rollback\n");
  writeFileSync(join(pRoot, "assets", "logo.svg"), "<svg/>\n");
  writeFileSync(join(pRoot, "spec.toml"), "[spec]\nschema = 1\n");

  for (let i = 1; i <= 9; i += 1) {
    writeFileSync(join(pRoot, "rules", `rule-${i}.md`), `# Rule ${i}\n`);
  }
  for (let i = 1; i <= 11; i += 1) {
    mkdirSync(join(pRoot, "skills", `skill-${i}`), { recursive: true });
    writeFileSync(join(pRoot, "skills", `skill-${i}`, "SKILL.md"), `# Skill ${i}\n`);
  }
  for (let i = 1; i <= 5; i += 1) {
    writeFileSync(join(pRoot, "agents", `agent-${i}.md`), `# Agent ${i}\n`);
  }
  return pRoot;
}

describe("audit-dod workspace verification", () => {
  it("passes on a compliant generated workspace and ignores prose alwaysOn mentions", () => {
    const ws = mkdtempSync(join(tmpdir(), "autopilot-dod-ok-"));
    try {
      const pRoot = createValidGeneratedWorkspace(ws);
      writeFileSync(
        join(pRoot, "rules", "rule-1.md"),
        `# Rule 1\nProse mention of alwaysOn: true should not count.\n${"x".repeat(20000)}\n`,
      );
      const res = auditGeneratedWorkspace(ws);
      assert.equal(res.ok, true, res.errors.join("; "));
      assert.equal(res.metrics.skills, 11);
      assert.equal(res.metrics.agents, 5);
      assert.equal(res.metrics.rules, 9);
    } finally {
      rmSync(ws, { recursive: true, force: true });
    }
  });

  it("rejects hollow configs, oversized alwaysOn rule, deep .sh secrets, and personal dirs in $P", () => {
    const ws = mkdtempSync(join(tmpdir(), "autopilot-dod-fail-"));
    try {
      const pRoot = createValidGeneratedWorkspace(ws);
      mkdirSync(join(pRoot, "profiles"), { recursive: true });
      writeFileSync(join(pRoot, ".claude-plugin", "plugin.json"), "{NOT JSON");
      writeFileSync(join(pRoot, "hooks.json"), "{}");
      writeFileSync(join(pRoot, "rules", "rule-2.md"), `---\nalwaysOn: true\n---\n${"a".repeat(1600)}\n`);
      const deep = join(pRoot, "skills", "skill-1", "a", "b", "c", "d", "e");
      mkdirSync(deep, { recursive: true });
      writeFileSync(join(deep, "leak.sh"), `${["NID", "AUT"].join("_")}=abcdefghijklmno12345\n`);

      const res = auditGeneratedWorkspace(ws);
      assert.equal(res.ok, false);
      assert.equal(res.errors.some((e) => e.includes("profiles")), true);
      assert.equal(res.errors.some((e) => e.includes("Invalid JSON")), true);
      assert.equal(res.errors.some((e) => e.includes("hooks.json")), true);
      assert.equal(res.errors.some((e) => e.includes("1,500B")), true);
      assert.equal(res.errors.some((e) => e.includes("Secret pattern")), true);
    } finally {
      rmSync(ws, { recursive: true, force: true });
    }
  });
});
