import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkManifests } from "../scripts/check-manifests.mjs";
import { readJson, repoRootFrom, writeJson } from "../scripts/lib/fs-utils.mjs";
import { bumpReleaseVersion } from "../scripts/release-bump.mjs";

const ROOT = repoRootFrom(import.meta.url, 1);

function copyManifestFixture(tmp) {
  for (const rel of [
    "package.json",
    "plugin.json",
    ".antigravity-plugin",
    ".claude-plugin",
    ".codex-plugin",
    ".agents",
    "gemini-extension.json",
    "assets",
    "skills",
  ]) {
    cpSync(join(ROOT, rel), join(tmp, rel), { recursive: true });
  }
}

describe("check-manifests and release-bump", () => {
  it("passes on live repository manifests and fails closed on empty/mismatched tags", () => {
    const pkg = readJson(join(ROOT, "package.json"));
    const res = checkManifests(ROOT, { tag: `v${pkg.version}` });
    assert.equal(res.ok, true, res.errors.join("; "));
    assert.equal(checkManifests(ROOT, { tag: "" }).ok, false);
  });

  it("rejects forbidden root keys, colliding marketplace name, bad skills path, and invalid marketplace JSON cleanly", () => {
    const tmp = mkdtempSync(join(tmpdir(), "autopilot-mp-"));
    try {
      copyManifestFixture(tmp);
      const p = readJson(join(tmp, "plugin.json"));
      p.hooks = { PreToolUse: [] };
      p.skills = "./README.md";
      p.logo = ".";
      writeJson(join(tmp, "plugin.json"), p);

      writeFileSync(join(tmp, ".claude-plugin/marketplace.json"), "{broken json");
      const codex = readJson(join(tmp, ".agents/plugins/marketplace.json"));
      codex.name = "modootoday";
      codex.plugins = "not-an-array";
      writeJson(join(tmp, ".agents/plugins/marketplace.json"), codex);

      const res = checkManifests(tmp);
      assert.equal(res.ok, false);
      assert.equal(res.errors.some((e) => e.includes("forbidden root manifest key")), true);
      assert.equal(res.errors.some((e) => e.includes("existing skills directory")), true);
      assert.equal(res.errors.some((e) => e.includes("logo file not found")), true);
      assert.equal(res.errors.some((e) => e.includes("invalid JSON")), true);
      assert.equal(res.errors.some((e) => e.includes("datalab-autopilot")), true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("bumps version atomically including quoted SKILL.md version without mutating on error", () => {
    const tmp = mkdtempSync(join(tmpdir(), "autopilot-bump-"));
    try {
      copyManifestFixture(tmp);
      const skillPath = join(tmp, "skills/blog-autopilot-builder/SKILL.md");
      writeFileSync(skillPath, "---\nname: blog-autopilot-builder\nmetadata:\n  version: \"0.1.0\"\n---\nbody\n");
      const bump = bumpReleaseVersion(tmp, "0.2.0");
      assert.equal(bump.ok, true, bump.error);
      assert.equal(checkManifests(tmp, { tag: "v0.2.0" }).ok, true);

      writeFileSync(skillPath, "no frontmatter\n");
      const failBump = bumpReleaseVersion(tmp, "0.3.0");
      assert.equal(failBump.ok, false);
      assert.equal(readJson(join(tmp, "package.json")).version, "0.2.0");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
