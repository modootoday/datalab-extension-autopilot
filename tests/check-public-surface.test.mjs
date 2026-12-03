import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkPublicSurface } from "../scripts/check-public-surface.mjs";
import { checkStagedLinks } from "../scripts/check-staged-links.mjs";
import { readJson, repoRootFrom, writeJson } from "../scripts/lib/fs-utils.mjs";
import {
  extractHeadingSlugs,
  extractMarkdownLinks,
  findBrokenStrongMarkdown,
  stripBalancedDetails,
} from "../scripts/lib/markdown-utils.mjs";
import {
  checkSocialDocs,
  extractSectionTextBlocks,
  measureThreadsLength,
  measureXWeightedLength,
} from "../scripts/lib/social-checks.mjs";

const ROOT = repoRootFrom(import.meta.url, 1);
const readFileSyncSafe = (p) => readFileSync(p, "utf8");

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
    ".codex-plugin",
    ".github",
    ".spec",
    "docs",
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
    assert.equal(res.checkedSocial, 2);
    assert.equal(res.checkedEvals, 10);

    // Verify all live X blocks in sns-kit.ko.md stay <= 270 weighted chars (free-tier margin)
    const snsText = readJson ? extractSectionTextBlocks(
      readFileSyncSafe(join(ROOT, "docs/social/sns-kit.ko.md")),
      "## 2. X",
    ) : [];
    for (const block of snsText) {
      assert.equal(measureXWeightedLength(block.text) <= 270, true, `X block #${block.index} exceeds 270w`);
    }
    assert.equal(measureThreadsLength("가a😀"), 6);
    assert.equal(measureXWeightedLength("테스트 https://autopilot.datalab.tools/ ok"), 6 + 1 + 23 + 3);

    const fenced = stripBalancedDetails("```html\n<details>\n```\n<details><summary>dev</summary>x</details>");
    assert.equal(fenced.ok, true);
    assert.equal(fenced.blockCount, 1);

    const commentInFence = stripBalancedDetails("Consumer\n\n```html\n<!-- unclosed\n```\n\n<details><summary>Dev</summary>SRP\n<!-- close -->\n</details>\n");
    assert.equal(commentInFence.ok, true);
    assert.equal(commentInFence.blockCount, 1);

    const fourTicks = stripBalancedDetails("````markdown\n```html\n<details>\n```\n````\n\n<details><summary>Dev</summary>x</details>\n");
    assert.equal(fourTicks.ok, true);
    assert.equal(fourTicks.blockCount, 1);

    const doubleBacktick = stripBalancedDetails("Consumer `` `<details>` `` ok\n<details><summary>Dev</summary>\nHidden\n</details>\n");
    assert.equal(doubleBacktick.ok, true);
    assert.equal(doubleBacktick.blockCount, 1);

    const bridgedComment = stripBalancedDetails("<!-- `a --> SRP <!-- b` -->\n<details><summary>Real</summary>OK</details>\n");
    assert.equal(bridgedComment.ok, true);
    assert.equal(bridgedComment.blockCount, 1);
    assert.match(bridgedComment.stripped, /\bSRP\b/);

    const abruptComment = stripBalancedDetails("<!--> SRP <!--->\n<details><summary>dev</summary>x</details>\n");
    assert.equal(abruptComment.ok, true);
    assert.equal(abruptComment.blockCount, 1);
    assert.match(abruptComment.stripped, /\bSRP\b/);

    const indentedCode = stripBalancedDetails("Intro\n\n    <details>\n\n<details><summary>dev</summary>x</details>\n");
    assert.equal(indentedCode.ok, true);
    assert.equal(indentedCode.blockCount, 1);

    assert.equal(extractHeadingSlugs("  ## Leading Space Heading\n").has("leading-space-heading"), true);
    assert.deepEqual(extractMarkdownLinks("Use `` `[broken](missing.md)` `` ok"), []);
    assert.deepEqual(extractMarkdownLinks("<!-- [broken](missing.md) -->"), []);
    assert.deepEqual(extractMarkdownLinks("See `start\n[broken](missing.md)\nend`"), []);
    assert.equal(extractMarkdownLinks("[guide](docs/guide(v1).md)")[0]?.filePart, "docs/guide(v1).md");
    assert.equal(extractMarkdownLinks("[g](docs/a\\(b\\).md)")[0]?.filePart, "docs/a(b).md");
    assert.equal(extractMarkdownLinks("[guide](<docs/my guide.md>)")[0]?.filePart, "docs/my guide.md");
    assert.deepEqual(
      extractMarkdownLinks('<picture><source srcset="./assets/a.svg 1x, ./assets/b.svg 2x"><img src="./assets/c.svg"></picture>').map((l) => l.filePart),
      ["./assets/a.svg", "./assets/b.svg", "./assets/c.svg"],
    );
    assert.deepEqual(findBrokenStrongMarkdown("혜택은 **100% 무료(MIT)**입니다."), ["**100% 무료(MIT)**"]);
    assert.deepEqual(findBrokenStrongMarkdown("혜택은 <strong>100% 무료(MIT)</strong>입니다."), []);
    assert.deepEqual(findBrokenStrongMarkdown("```md\n**100% 무료(MIT)**입니다\n```"), []);

    const stageOuter = mkdtempSync(join(tmpdir(), "autopilot-stage-wrap-"));
    const stage = join(stageOuter, "stage");
    const outside = join(stageOuter, "outside");
    mkdirSync(join(stage, "docs"), { recursive: true });
    mkdirSync(join(stage, "sub"), { recursive: true });
    mkdirSync(outside, { recursive: true });
    try {
      writeFileSync(join(outside, "secret.md"), "# Secret\n");
      symlinkSync(outside, join(stage, "escape_dir"), process.platform === "win32" ? "junction" : "dir");
      writeFileSync(join(stage, "docs", "한글 문서.md"), "# 제목 테스트\n");
      writeFileSync(
        join(stage, "README.md"),
        '# Hello World\nSee [ok](#hello-world), [bad](#missing), [esc](../x.md), [junc](escape_dir/secret.md), [dir](sub), [ref][1], [mref][2], <a href="missing-html.md">h</a>, and <a href=../outside/secret.md>u</a>.\n\n[1]: ./missing-ref.md\n[2]:\n  ../outside/secret.md\n',
      );
      const badStage = checkStagedLinks(stage);
      assert.equal(badStage.ok, false);
      assert.equal(badStage.errors.some((e) => e.includes("broken staged anchor")), true);
      assert.equal(badStage.errors.filter((e) => e.includes("escapes archive root in")).length, 3);
      assert.equal(badStage.errors.some((e) => e.includes("via symlink/junction")), true);
      assert.equal(badStage.errors.some((e) => e.includes("must target a regular file")), true);
      assert.equal(badStage.errors.some((e) => e.includes("missing-ref.md")), true);
      assert.equal(badStage.errors.some((e) => e.includes("missing-html.md")), true);

      writeFileSync(
        join(stage, "README.md"),
        "# Hello World\nSee [ok](#hello-world) and [pct](docs/한글%20문서.md#%EC%A0%9C%EB%AA%A9-%ED%85%8C%EC%8A%A4%ED%8A%B8).\n",
      );
      const goodStage = checkStagedLinks(stage);
      assert.equal(goodStage.ok, true, goodStage.errors.join("; "));
    } finally {
      rmSync(stageOuter, { recursive: true, force: true });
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
        `# Bad\n<details><details><summary>nested</summary></details></details>\nMCP_서버 **100% 무료(MIT)**입니다 at ${leakedPosix} [bad](#fake-anchor) [x](nope.md) [esc](../outside.md).\n`,
      );
      const pj = readJson(join(tmp, "plugin.json"));
      pj.suggestedPrompts = ["MCP_서버 설정해 줘"];
      writeJson(join(tmp, "plugin.json"), pj);

      const codexPj = readJson(join(tmp, ".codex-plugin/plugin.json"));
      codexPj.interface.defaultPrompt = ["Specfold 설정해 줘"];
      writeJson(join(tmp, ".codex-plugin/plugin.json"), codexPj);

      writeFileSync(join(tmp, ".github/CODEOWNERS"), "* foo@example.com\n");
      writeFileSync(join(tmp, "evals/persona-nondev-no-node/graders/behavior.md"), "FAIL always without pass");
      writeFileSync(join(tmp, "evals/resume-bootstrap-state/prompt.md"), `/${"ho"}${"me"}/alice leaked path in eval prompt!`);
      writeFileSync(
        join(tmp, "docs/social/sns-kit.ko.md"),
        `## 1. Threads\n\`\`\`text\n${"가".repeat(501)}\n\`\`\`\n## 2. X\n\`\`\`text\n${"한".repeat(141)}\n\`\`\`\n`,
      );
      writeFileSync(join(tmp, "docs/social/meta-seo-aeo-geo.md"), "혜택은 **100% 무료(MIT)**입니다.\n");

      const res = checkPublicSurface(tmp);
      assert.equal(res.ok, false);
      assert.equal(res.errors.some((e) => e.includes("Threads block #1")), true);
      assert.equal(res.errors.some((e) => e.includes("X block #1")), true);
      assert.equal(res.errors.some((e) => e.includes("docs/social/meta-seo-aeo-geo.md")), true);
      assert.equal(res.errors.some((e) => e.includes("nested <details>")), true);
      assert.equal(res.errors.some((e) => e.includes("3,300 KRW")), true);
      assert.equal(res.errors.some((e) => e.includes("internal developer jargon")), true);
      assert.equal(res.errors.some((e) => e.includes("suggestedPrompts leaks")), true);
      assert.equal(res.errors.some((e) => e.includes("interface.defaultPrompt leaks")), true);
      assert.equal(res.errors.some((e) => e.includes("valid @owner handle")), true);
      assert.equal(res.errors.some((e) => e.includes("broken markdown anchor")), true);
      assert.equal(res.errors.some((e) => e.includes("broken CommonMark bold")), true);
      assert.equal(res.errors.some((e) => e.includes("broken relative link")), true);
      assert.equal(res.errors.some((e) => e.includes("escapes repository root")), true);
      assert.equal(res.errors.some((e) => e.includes("PASS criterion")), true);
      assert.equal(res.errors.filter((e) => e.includes("local machine path leaked")).length >= 2, true);
    } finally {
      rmSync(outer, { recursive: true, force: true });
    }
  });
});
