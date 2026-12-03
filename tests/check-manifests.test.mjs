import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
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
    "GEMINI.md",
    "assets",
    "skills",
    "templates",
  ]) {
    cpSync(join(ROOT, rel), join(tmp, rel), { recursive: true });
  }
}

describe("check-manifests and release-bump", () => {
  it("passes on live repository manifests and fails closed on empty/mismatched tags", () => {
    const pkg = readJson(join(ROOT, "package.json"));
    assert.equal(pkg.scripts["release:verify"], "node scripts/check-manifests.mjs");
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

      const claudePlugin = readJson(join(tmp, ".claude-plugin/plugin.json"));
      claudePlugin.author = { name: "   " };
      claudePlugin.skills = "./";
      writeJson(join(tmp, ".claude-plugin/plugin.json"), claudePlugin);

      const codexPlugin = readJson(join(tmp, ".codex-plugin/plugin.json"));
      codexPlugin.interface.logo = "../escape.svg";
      writeJson(join(tmp, ".codex-plugin/plugin.json"), codexPlugin);

      const geminiExt = readJson(join(tmp, "gemini-extension.json"));
      geminiExt.contextFileName = "../missing.md";
      writeJson(join(tmp, "gemini-extension.json"), geminiExt);

      const claudeMp = readJson(join(tmp, ".claude-plugin/marketplace.json"));
      claudeMp.plugins.push({ name: "evil-extra", version: "9.9.9", source: "../../outside", author: { name: "   " } });
      writeJson(join(tmp, ".claude-plugin/marketplace.json"), claudeMp);

      const codex = readJson(join(tmp, ".agents/plugins/marketplace.json"));
      codex.name = "modootoday";
      codex.interface = { displayName: "   " };
      codex.plugins = [{ name: "datalab-extension-autopilot", version: "0.1.0", source: { source: "github" }, policy: { installation: "AVAILABLE" } }];
      writeJson(join(tmp, ".agents/plugins/marketplace.json"), codex);

      const res = checkManifests(tmp);
      assert.equal(res.ok, false);
      assert.equal(res.errors.some((e) => e.includes(".antigravity-plugin/plugin.json")), true);
      assert.equal(res.errors.some((e) => e.includes('must not declare "skills"')), true);
      assert.equal(res.errors.some((e) => e.includes("forbidden root manifest key")), true);
      assert.equal(res.errors.some((e) => e.includes("logo file not found")), true);
      assert.equal(res.errors.some((e) => e.includes("interface.logo file not found")), true);
      assert.equal(res.errors.some((e) => e.includes("contextFileName file not found")), true);
      assert.equal(res.errors.some((e) => e.includes("non-empty author.name")), true);
      assert.equal(res.errors.some((e) => e.includes("containing <slug>/SKILL.md")), true);
      assert.equal(res.errors.some((e) => e.includes("evil-extra")), true);
      assert.equal(res.errors.some((e) => e.includes("valid in-repo source directory")), true);
      assert.equal(res.errors.some((e) => e.includes("non-empty interface.displayName")), true);
      assert.equal(res.errors.some((e) => e.includes("non-local Codex source requires url or repo")), true);
      assert.equal(res.errors.some((e) => e.includes("datalab-autopilot")), true);

      // null JSON root must produce structured error (no TypeError)
      writeFileSync(join(tmp, "plugin.json"), "null\n");
      const nullRes = checkManifests(tmp);
      assert.equal(nullRes.ok, false);
      assert.equal(nullRes.errors.some((e) => e.includes("plugin.json must contain a JSON object")), true);

      // Strict CLI flag checks
      const mpCli = join(ROOT, "scripts/check-manifests.mjs");
      const bumpCli = join(ROOT, "scripts/release-bump.mjs");
      assert.equal(spawnSync(process.execPath, [mpCli, "--tag=v0.1.0", "--tag=v9.9.9"]).status, 1);
      assert.equal(spawnSync(process.execPath, [mpCli, "--unknown-flag", "bogus"]).status, 1);
      assert.equal(spawnSync(process.execPath, [bumpCli, "0.2.0", "--dry-run", "--unknown-flag"]).status, 1);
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
      assert.equal(readJson(join(tmp, "templates/datalab-blog-autopilot/template-manifest.json")).version, "0.2.0");
      assert.equal(readJson(join(tmp, "templates/datalab-blog-autopilot/package.json")).version, "0.2.0");
      const updatedSkill = readText(skillPath);
      assert.match(updatedSkill, /^version: 9\.9\.9$/m);
      assert.match(updatedSkill, /^  version: "0\.2\.0"$/m);

      const mp = readJson(join(tmp, ".claude-plugin/marketplace.json"));
      mp.plugins = [];
      writeJson(join(tmp, ".claude-plugin/marketplace.json"), mp);
      const emptyMp = bumpReleaseVersion(tmp, "0.3.0");
      assert.equal(emptyMp.ok, false);
      assert.match(emptyMp.error ?? "", /non-empty array/);

      mp.plugins = "corrupt";
      writeJson(join(tmp, ".claude-plugin/marketplace.json"), mp);
      const badMp = bumpReleaseVersion(tmp, "0.3.0");
      assert.equal(badMp.ok, false);
      assert.match(badMp.error ?? "", /non-empty array/);
      assert.equal(readJson(join(tmp, "package.json")).version, "0.2.0");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
