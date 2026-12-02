import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkSkills } from "../scripts/check-skills.mjs";
import { parseFrontmatter, repoRootFrom } from "../scripts/lib/fs-utils.mjs";

const ROOT = repoRootFrom(import.meta.url, 1);

describe("check-skills progressive disclosure, frontmatter, and link checks", () => {
  it("passes on live repository skills and handles empty/EOF frontmatter cleanly", () => {
    const res = checkSkills(ROOT);
    assert.equal(res.ok, true, res.errors.join("; "));
    assert.equal(res.skillCount >= 1, true);
    assert.equal(res.linkCount >= 15, true);
    assert.equal(parseFrontmatter(null), null);
    assert.deepEqual(parseFrontmatter("---\n---")?.data, {});
    assert.equal(parseFrontmatter("---\nname: ok\n---")?.data?.name, "ok");
    assert.equal(parseFrontmatter("\uFEFF---\nname: bom-ok\n---\nbody")?.data?.name, "bom-ok");
    assert.equal(parseFrontmatter("---  \nname: ws-ok\n---  \nbody")?.data?.name, "ws-ok");
  });

  it("rejects datalab- prefix, missing domain/locales/bin, broken #anchor, and escaping or broken links", () => {
    const tmp = mkdtempSync(join(tmpdir(), "autopilot-skills-"));
    try {
      cpSync(join(ROOT, "package.json"), join(tmp, "package.json"));
      mkdirSync(join(tmp, "skills", "datalab-bad", "references"), { recursive: true });
      writeFileSync(join(tmp, "skills", "datalab-bad", "references", "ok.md"), "# Real Heading\n");
      writeFileSync(
        join(tmp, "skills", "datalab-bad", "SKILL.md"),
        `---
name: datalab-bad
description: Valid ASCII description long enough to pass length. Use when testing. Not for production.
metadata:
  version: 0.1.0
  tier: free
  level: L5
  install: optional
---
See [missing](references/nope.md), [bad-anchor](references/ok.md#does-not-exist), [escape](../../package.json), and [cross-drive](Z:/outside/file.md).
`,
      );
      const res = checkSkills(tmp);
      assert.equal(res.ok, false);
      assert.equal(res.errors.some((e) => e.includes('must not start with "datalab-"')), true);
      assert.equal(res.errors.some((e) => e.includes("metadata.domain")), true);
      assert.equal(res.errors.some((e) => e.includes("metadata.locales")), true);
      assert.equal(res.errors.some((e) => e.includes("metadata.requires.bin")), true);
      assert.equal(res.errors.some((e) => e.includes("broken markdown link")), true);
      assert.equal(res.errors.some((e) => e.includes("broken markdown anchor")), true);
      assert.equal(res.errors.filter((e) => e.includes("escapes skill root")).length, 2);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
