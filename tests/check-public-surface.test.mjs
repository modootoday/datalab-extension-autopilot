import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkPublicSurface } from "../scripts/check-public-surface.mjs";
import { readJson, repoRootFrom, writeJson } from "../scripts/lib/fs-utils.mjs";

const ROOT = repoRootFrom(import.meta.url, 1);

function copyPublicFixture(tmp) {
  for (const rel of [
    "README.md",
    "AGENTS.md",
    "CODE_OF_CONDUCT.md",
    "SECURITY.md",
    "CONTRIBUTING.md",
    "CHANGELOG.md",
    "LICENSE",
    "plugin.json",
    ".antigravity-plugin",
    ".github",
    ".spec",
    "evals",
  ]) {
    cpSync(join(ROOT, rel), join(tmp, rel), { recursive: true });
  }
}

describe("check-public-surface consumer UX, transparency, and persona evals", () => {
  it("passes on live repository public surfaces and all 7 P1-P5 evals", () => {
    const res = checkPublicSurface(ROOT);
    assert.equal(res.ok, true, res.errors.join("; "));
    assert.equal(res.checkedDocs, 7);
    assert.equal(res.checkedEvals, 7);
  });

  it("blocks unclosed <details>, SRP/MCP jargon, generic user path leaks, empty evals, broken anchors, and missing suggestedPrompts", () => {
    const tmp = mkdtempSync(join(tmpdir(), "autopilot-pub-"));
    try {
      copyPublicFixture(tmp);
      const leakedPosix = `/${"Use"}${"rs"}/홍길동`;
      writeFileSync(
        join(tmp, "README.md"),
        `# Bad\n<details><details><summary>nested</summary></details></details>\nMCP_서버 at ${leakedPosix} [bad](#fake-anchor) [x](nope.md).\n`,
      );
      const ap = readJson(join(tmp, ".antigravity-plugin/plugin.json"));
      delete ap.suggestedPrompts;
      writeJson(join(tmp, ".antigravity-plugin/plugin.json"), ap);

      const pj = readJson(join(tmp, "plugin.json"));
      pj.suggestedPrompts = ["MCP_서버 설정해 줘"];
      writeJson(join(tmp, "plugin.json"), pj);

      writeFileSync(join(tmp, ".github/CODEOWNERS"), "* foo@example.com\n");
      writeFileSync(join(tmp, "evals/persona-nondev-no-node/graders/behavior.md"), "FAIL always without pass");
      writeFileSync(join(tmp, "evals/resume-bootstrap-state/prompt.md"), `/${"ho"}${"me"}/alice leaked path in eval prompt!`);

      const res = checkPublicSurface(tmp);
      assert.equal(res.ok, false);
      assert.equal(res.errors.some((e) => e.includes("nested <details>")), true);
      assert.equal(res.errors.some((e) => e.includes("3,300 KRW")), true);
      assert.equal(res.errors.some((e) => e.includes("internal developer jargon")), true);
      assert.equal(res.errors.some((e) => e.includes("1..3 non-empty suggestedPrompts")), true);
      assert.equal(res.errors.some((e) => e.includes("suggestedPrompt leaks")), true);
      assert.equal(res.errors.some((e) => e.includes("valid @owner handle")), true);
      assert.equal(res.errors.some((e) => e.includes("broken markdown anchor")), true);
      assert.equal(res.errors.some((e) => e.includes("broken relative link")), true);
      assert.equal(res.errors.some((e) => e.includes("PASS criterion")), true);
      assert.equal(res.errors.filter((e) => e.includes("local machine path leaked")).length >= 2, true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
