import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkManifests } from "../scripts/check-manifests.mjs";
import { readJson, readText, repoRootFrom, writeJson } from "../scripts/lib/fs-utils.mjs";
import { bumpReleaseVersion } from "../scripts/release-bump.mjs";

const ROOT = repoRootFrom(import.meta.url, 1);

function copyManifestFixture(tmp) {
  for (const rel of [
    "package.json",
    "plugin.json",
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

  it("rejects forbidden keys, coexisting .antigravity-plugin, plugin.json skills, escaping marketplace source, and bad JSON", () => {
    const tmp = mkdtempSync(join(tmpdir(), "autopilot-mp-"));
    try {
      copyManifestFixture(tmp);
      mkdirSync(join(tmp, ".antigravity-plugin"), { recursive: true });
      writeJson(join(tmp, ".antigravity-plugin/plugin.json"), { name: "datalab-extension-autopilot" });

      const p = readJson(join(tmp, "plugin.json"));
      p.hooks = { PreToolUse: [] };
      p.skills = "./skills";
      p.logo = ".";
      writeJson(join(tmp, "plugin.json"), p);

      const claudeMp = readJson(join(tmp, ".claude-plugin/marketplace.json"));
      claudeMp.plugins[0].source = "../";
      writeJson(join(tmp, ".claude-plugin/marketplace.json"), claudeMp);

      const codex = readJson(join(tmp, ".agents/plugins/marketplace.json"));
      codex.name = "modootoday";
      codex.plugins = "not-an-array";
      writeJson(join(tmp, ".agents/plugins/marketplace.json"), codex);

      const res = checkManifests(tmp);
      assert.equal(res.ok, false);
      assert.equal(res.errors.some((e) => e.includes(".antigravity-plugin/plugin.json")), true);
      assert.equal(res.errors.some((e) => e.includes('must not declare "skills"')), true);
      assert.equal(res.errors.some((e) => e.includes("forbidden root manifest key")), true);
      assert.equal(res.errors.some((e) => e.includes("logo file not found")), true);
      assert.equal(res.errors.some((e) => e.includes("valid in-repo source directory")), true);
      assert.equal(res.errors.some((e) => e.includes("datalab-autopilot")), true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("bumps only metadata.version in SKILL.md and fails cleanly on corrupt marketplace plugins", () => {
    const tmp = mkdtempSync(join(tmpdir(), "autopilot-bump-"));
    try {
      copyManifestFixture(tmp);
      const skillPath = join(tmp, "skills/blog-autopilot-builder/SKILL.md");
      writeFileSync(
        skillPath,
        '---\nname: blog-autopilot-builder\nversion: 9.9.9\nmetadata:\n  version: "0.1.0"\n---\nbody\n',
      );
      const bump = bumpReleaseVersion(tmp, "0.2.0");
      assert.equal(bump.ok, true, bump.error);
      assert.equal(checkManifests(tmp, { tag: "v0.2.0" }).ok, true);
      const updatedSkill = readText(skillPath);
      assert.match(updatedSkill, /^version: 9\.9\.9$/m);
      assert.match(updatedSkill, /^  version: "0\.2\.0"$/m);

      const mp = readJson(join(tmp, ".claude-plugin/marketplace.json"));
      mp.plugins = "corrupt";
      writeJson(join(tmp, ".claude-plugin/marketplace.json"), mp);
      const badMp = bumpReleaseVersion(tmp, "0.3.0");
      assert.equal(badMp.ok, false);
      assert.match(badMp.error ?? "", /plugins must be an array/);
      assert.equal(readJson(join(tmp, "package.json")).version, "0.2.0");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
