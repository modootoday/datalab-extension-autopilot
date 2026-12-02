import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkPublicSurface } from "../scripts/check-public-surface.mjs";
import { checkStagedLinks } from "../scripts/check-staged-links.mjs";
import { readJson, repoRootFrom, writeJson } from "../scripts/lib/fs-utils.mjs";
import { stripBalancedDetails } from "../scripts/lib/markdown-utils.mjs";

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
    ".github",
    ".spec",
    "evals",
  ]) {
    cpSync(join(ROOT, rel), join(tmp, rel), { recursive: true });
  }
}

describe("check-public-surface consumer UX, transparency, staged links, and persona evals", () => {
  it("passes on live repository public surfaces, ignores fenced <details>, and validates staged anchors", () => {
    const res = checkPublicSurface(ROOT);
    assert.equal(res.ok, true, res.errors.join("; "));
    assert.equal(res.checkedDocs, 7);
    assert.equal(res.checkedEvals, 7);

    const fenced = stripBalancedDetails("```html\n<details>\n```\n<details><summary>dev</summary>x</details>");
    assert.equal(fenced.ok, true);
    assert.equal(fenced.blockCount, 1);

    const commentInFence = stripBalancedDetails("Consumer\n\n```html\n<!-- unclosed\n```\n\n<details><summary>Dev</summary>SRP\n<!-- close -->\n</details>\n");
    assert.equal(commentInFence.ok, true);
    assert.equal(commentInFence.blockCount, 1);

    const fourTicks = stripBalancedDetails("````markdown\n```html\n<details>\n```\n````\n\n<details><summary>Dev</summary>x</details>\n");
    assert.equal(fourTicks.ok, true);
    assert.equal(fourTicks.blockCount, 1);

    const stage = mkdtempSync(join(tmpdir(), "autopilot-stage-"));
    try {
      writeFileSync(
        join(stage, "README.md"),
        '# Hello World\nSee [ok](#hello-world), [bad](#missing), [esc](../x.md), [ref][1], and <a href="missing-html.md">h</a>.\n\n[1]: ./missing-ref.md\n',
      );
      const badStage = checkStagedLinks(stage);
      assert.equal(badStage.ok, false);
      assert.equal(badStage.errors.some((e) => e.includes("broken staged anchor")), true);
      assert.equal(badStage.errors.some((e) => e.includes("escapes archive root")), true);
      assert.equal(badStage.errors.some((e) => e.includes("missing-ref.md")), true);
      assert.equal(badStage.errors.some((e) => e.includes("missing-html.md")), true);

      writeFileSync(join(stage, "README.md"), "# Hello World\nSee [ok](#hello-world).\n");
      assert.equal(checkStagedLinks(stage).ok, true);
    } finally {
      rmSync(stage, { recursive: true, force: true });
    }
  });

  it("blocks nested <details>, SRP/MCP jargon, generic user path leaks, escaping links, empty evals, broken anchors, and jargon prompts", () => {
    const outer = mkdtempSync(join(tmpdir(), "autopilot-pub-wrap-"));
    const tmp = join(outer, "repo");
    mkdirSync(tmp, { recursive: true });
    try {
      writeFileSync(join(outer, "outside.md"), "# Outside\n");
      copyPublicFixture(tmp);
      const leakedPosix = `/${"Use"}${"rs"}/홍길동`;
      writeFileSync(
        join(tmp, "README.md"),
        `# Bad\n<details><details><summary>nested</summary></details></details>\nMCP_서버 at ${leakedPosix} [bad](#fake-anchor) [x](nope.md) [esc](../outside.md).\n`,
      );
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
      assert.equal(res.errors.some((e) => e.includes("suggestedPrompt leaks")), true);
      assert.equal(res.errors.some((e) => e.includes("valid @owner handle")), true);
      assert.equal(res.errors.some((e) => e.includes("broken markdown anchor")), true);
      assert.equal(res.errors.some((e) => e.includes("broken relative link")), true);
      assert.equal(res.errors.some((e) => e.includes("escapes repository root")), true);
      assert.equal(res.errors.some((e) => e.includes("PASS criterion")), true);
      assert.equal(res.errors.filter((e) => e.includes("local machine path leaked")).length >= 2, true);
    } finally {
      rmSync(outer, { recursive: true, force: true });
    }
  });
});
