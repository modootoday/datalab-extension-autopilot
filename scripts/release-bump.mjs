#!/usr/bin/env node
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDirectRun, readJson, readText, repoRootFrom, writeJson } from "./lib/fs-utils.mjs";

const JSON_VERSION_FILES = [
  "package.json",
  "plugin.json",
  ".antigravity-plugin/plugin.json",
  ".claude-plugin/plugin.json",
  ".codex-plugin/plugin.json",
  "gemini-extension.json",
];

const MARKETPLACE_FILES = [
  ".claude-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
];

const SKILL_MD_REL = "skills/blog-autopilot-builder/SKILL.md";

/**
 * Synchronize SemVer atomically across package.json, all multi-host manifests, and SKILL.md.
 * Validates every target before writing any file.
 * @param {string} rootDir
 * @param {string} nextVersion
 * @param {{ dryRun?: boolean }} [opts]
 * @returns {{ ok: boolean, updated: string[], error?: string }}
 */
export function bumpReleaseVersion(rootDir, nextVersion, opts = {}) {
  if (!/^\d+\.\d+\.\d+$/.test(nextVersion)) {
    return { ok: false, updated: [], error: `Invalid SemVer "${nextVersion}" (expected X.Y.Z)` };
  }

  const stagedJson = [];
  for (const rel of JSON_VERSION_FILES) {
    const abs = join(rootDir, rel);
    if (!existsSync(abs)) return { ok: false, updated: [], error: `Missing manifest file: ${rel}` };
    const data = readJson(abs);
    data.version = nextVersion;
    stagedJson.push({ rel, abs, data });
  }

  for (const rel of MARKETPLACE_FILES) {
    const abs = join(rootDir, rel);
    if (!existsSync(abs)) return { ok: false, updated: [], error: `Missing marketplace file: ${rel}` };
    const data = readJson(abs);
    for (const plugin of data.plugins ?? []) {
      plugin.version = nextVersion;
    }
    stagedJson.push({ rel, abs, data });
  }

  const skillAbs = join(rootDir, SKILL_MD_REL);
  if (!existsSync(skillAbs)) return { ok: false, updated: [], error: `Missing ${SKILL_MD_REL}` };
  const current = readText(skillAbs);
  const fmEnd = /\n---(?:\n|$)/.exec(current.slice(3));
  if (!current.startsWith("---\n") || !fmEnd) {
    return { ok: false, updated: [], error: `Invalid YAML frontmatter in ${SKILL_MD_REL}` };
  }
  const splitIdx = 3 + fmEnd.index;
  const frontmatter = current.slice(0, splitIdx);
  const rest = current.slice(splitIdx);
  const verRe = /^(\s*version:\s*)(["']?)[0-9]+\.[0-9]+\.[0-9]+\2/m;
  if (!verRe.test(frontmatter)) {
    return { ok: false, updated: [], error: `Could not locate metadata.version in ${SKILL_MD_REL}` };
  }
  const nextFm = frontmatter.replace(verRe, `$1$2${nextVersion}$2`);

  const updated = [...stagedJson.map((item) => item.rel), SKILL_MD_REL];
  if (!opts.dryRun) {
    for (const item of stagedJson) writeJson(item.abs, item.data);
    writeFileSync(skillAbs, `${nextFm}${rest}`, "utf8");
  }
  return { ok: true, updated };
}

if (isDirectRun(import.meta.url)) {
  const rootDir = repoRootFrom(import.meta.url, 1);
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const version = args.find((a) => !a.startsWith("--")) ?? "";
  const result = bumpReleaseVersion(rootDir, version, { dryRun });
  if (!result.ok) {
    console.error(`release-bump: FAIL: ${result.error}`);
    console.error("Usage: npm run release:bump -- <X.Y.Z> [--dry-run]");
    process.exit(1);
  }
  console.log(
    `release-bump: ${dryRun ? "DRY-RUN" : "UPDATED"} v${version} across ${result.updated.length} files`,
  );
}
