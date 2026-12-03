import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkGovernance } from "../scripts/check-governance.mjs";
import { readJson, repoRootFrom, writeJson } from "../scripts/lib/fs-utils.mjs";

const ROOT = repoRootFrom(import.meta.url, 1);

describe("check-governance 5-pillar invariants", () => {
  it("passes on live repository with 0 runtime deps, LF endings, active ADR, and <=250L modules", () => {
    const res = checkGovernance(ROOT);
    assert.equal(res.ok, true, res.errors.join("; "));
    assert.equal(res.checkedModules >= 8, true);
  });

  it("rejects runtime deps, oversized AGENTS.md, SRP >250L, CRLF, secrets, and disallowed skill refs", () => {
    const tmp = mkdtempSync(join(tmpdir(), "autopilot-gov-"));
    try {
      for (const rel of [
        "package.json",
        "AGENTS.md",
        "CLAUDE.md",
        "GEMINI.md",
        "README.md",
        "CODE_OF_CONDUCT.md",
        "CONTRIBUTING.md",
        "SECURITY.md",
        "CHANGELOG.md",
        "LICENSE",
        "spec.toml",
        ".github",
        ".spec",
        "evals",
        "qa",
        "scripts",
      ]) {
        cpSync(join(ROOT, rel), join(tmp, rel), { recursive: true });
      }
      const pkg = readJson(join(tmp, "package.json"));
      pkg.dependencies = { lodash: "4.17.21" };
      writeJson(join(tmp, "package.json"), pkg);

      writeFileSync(join(tmp, "AGENTS.md"), `\uFEFF---\ntitle: fm\n---\n${"a".repeat(6500)}`);
      writeFileSync(join(tmp, "scripts", "bloated.mjs"), `${"// line\n".repeat(260)}`);
      writeFileSync(join(tmp, "scripts", "crlf.mjs"), "export const x = 1;\r\n");
      const fakeKey = ["sk", "proj", "1234567890abcdefghijklmnop"].join("-");
      const fakeGh = ["ghp", "123456789012345678901234567890"].join("_");
      const bannedRef = ["datalab", "harness"].join("-");
      writeFileSync(join(tmp, "README.md"), `leak ${fakeKey} and ${bannedRef}\n`);
      writeFileSync(join(tmp, ".github", "CODEOWNERS"), `* @myso-kr # ${fakeGh}\r\n`);
      mkdirSync(join(tmp, ".spec", "adr", "subdir.adr.md"), { recursive: true });
      writeFileSync(join(tmp, "scripts", "smuggled.mjs"), Buffer.from(`\x00// ${fakeGh}\r\n`, "utf8"));

      const res = checkGovernance(`${tmp}/`);
      assert.equal(res.ok, false);
      assert.equal(res.errors.some((e) => e.includes("0 runtime dependencies")), true);
      assert.equal(res.errors.some((e) => e.includes("AGENTS.md is")), true);
      assert.equal(res.errors.some((e) => e.includes("AGENTS.md must be plain markdown without YAML frontmatter")), true);
      assert.equal(res.errors.some((e) => e.includes("AGENTS.md must document PR-only CI policy")), true);
      assert.equal(res.errors.some((e) => e.includes("UTF-8 BOM forbidden in AGENTS.md")), true);
      assert.equal(res.errors.some((e) => e.includes("SRP line cap exceeded")), true);
      assert.equal(res.errors.some((e) => e.includes("CRLF") && e.includes("CODEOWNERS")), true);
      assert.equal(res.errors.some((e) => e.includes("GitHub PAT") && e.includes("CODEOWNERS")), true);
      assert.equal(res.errors.some((e) => e.includes("non-file ADR entry forbidden")), true);
      assert.equal(res.errors.some((e) => e.includes("NUL byte forbidden") && e.includes("smuggled.mjs")), true);
      assert.equal(res.errors.some((e) => e.includes("GitHub PAT") && e.includes("smuggled.mjs")), true);
      assert.equal(res.errors.some((e) => e.includes("OpenAI Secret Key")), true);
      assert.equal(res.errors.some((e) => e.includes("Disallowed external skill reference")), true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
