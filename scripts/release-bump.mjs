#!/usr/bin/env node
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDirectRun, readJson, readText, repoRootFrom, writeJson } from "./lib/fs-utils.mjs";

const JSON_VERSION_FILES = [
  "package.json",
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".codex-plugin/plugin.json",
  "gemini-extension.json",
];

const MARKETPLACE_FILES = [
  ".claude-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
];

const TEMPLATE_ROOT_REL = "templates/datalab-blog-autopilot";
const TEMPLATE_JSON_FILES = [
  "template-manifest.json",
  "package.json",
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".codex-plugin/plugin.json",
  "gemini-extension.json",
];

const SKILL_MD_REL = "skills/blog-autopilot-builder/SKILL.md";

function replaceMetadataVersion(frontmatter, nextVersion) {
  const lines = frontmatter.split("\n");
  let inMetadata = false;
  let replaced = false;
  const updated = lines.map((line) => {
    if (/^metadata:\s*$/.test(line)) {
      inMetadata = true;
      return line;
    }
    if (inMetadata && /^[A-Za-z0-9_-]+:/.test(line)) {
      inMetadata = false;
    }
    if (inMetadata && !replaced && /^  version:\s*(["']?)[0-9]+\.[0-9]+\.[0-9]+\1\s*$/.test(line)) {
      replaced = true;
      return line.replace(/^(\s*version:\s*)(["']?)[0-9]+\.[0-9]+\.[0-9]+\2(\s*)$/, `$1$2${nextVersion}$2$3`);
    }
    return line;
  });
  return replaced ? updated.join("\n") : null;
}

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
    let data;
    try {
      data = readJson(abs);
    } catch (err) {
      return { ok: false, updated: [], error: `Invalid JSON in ${rel}: ${err.message}` };
    }
    if (data === null || typeof data !== "object" || Array.isArray(data)) {
      return { ok: false, updated: [], error: `${rel} must contain a JSON object` };
    }
    data.version = nextVersion;
    stagedJson.push({ rel, abs, data });
  }

  for (const rel of MARKETPLACE_FILES) {
    const abs = join(rootDir, rel);
    if (!existsSync(abs)) return { ok: false, updated: [], error: `Missing marketplace file: ${rel}` };
    let data;
    try {
      data = readJson(abs);
    } catch (err) {
      return { ok: false, updated: [], error: `Invalid JSON in ${rel}: ${err.message}` };
    }
    if (!Array.isArray(data?.plugins) || data.plugins.length === 0 || data.plugins.some((p) => p === null || typeof p !== "object" || Array.isArray(p))) {
      return { ok: false, updated: [], error: `${rel} plugins must be a non-empty array of objects` };
    }
    for (const plugin of data.plugins) {
      plugin.version = nextVersion;
    }
    stagedJson.push({ rel, abs, data });
  }

  const templateDir = join(rootDir, TEMPLATE_ROOT_REL);
  if (existsSync(templateDir)) {
    for (const tplRel of TEMPLATE_JSON_FILES) {
      const rel = `${TEMPLATE_ROOT_REL}/${tplRel}`;
      const abs = join(rootDir, rel);
      if (!existsSync(abs)) return { ok: false, updated: [], error: `Missing template manifest file: ${rel}` };
      const data = readJson(abs);
      if (data === null || typeof data !== "object" || Array.isArray(data)) {
        return { ok: false, updated: [], error: `${rel} must contain a JSON object` };
      }
      data.version = nextVersion;
      stagedJson.push({ rel, abs, data });
    }
    const tplMpRel = `${TEMPLATE_ROOT_REL}/.claude-plugin/marketplace.json`;
    const tplMpAbs = join(rootDir, tplMpRel);
    if (existsSync(tplMpAbs)) {
      const data = readJson(tplMpAbs);
      if (!Array.isArray(data?.plugins) || data.plugins.length === 0) {
        return { ok: false, updated: [], error: `${tplMpRel} plugins must be a non-empty array` };
      }
      for (const p of data.plugins) p.version = nextVersion;
      stagedJson.push({ rel: tplMpRel, abs: tplMpAbs, data });
    }
  }

  const skillAbs = join(rootDir, SKILL_MD_REL);
  if (!existsSync(skillAbs)) return { ok: false, updated: [], error: `Missing ${SKILL_MD_REL}` };
  const current = readText(skillAbs).replace(/^\uFEFF/, "");
  const openMatch = /^---[ \t]*\n/.exec(current);
  const fmEnd = openMatch ? /\n---[ \t]*(?:\n|$)/.exec(current.slice(openMatch[0].length - 1)) : null;
  if (!openMatch || !fmEnd) {
    return { ok: false, updated: [], error: `Invalid YAML frontmatter in ${SKILL_MD_REL}` };
  }
  const splitIdx = openMatch[0].length - 1 + fmEnd.index;
  const frontmatter = current.slice(0, splitIdx);
  const rest = current.slice(splitIdx);
  const nextFm = replaceMetadataVersion(frontmatter, nextVersion);
  if (!nextFm) {
    return { ok: false, updated: [], error: `Could not locate metadata.version in ${SKILL_MD_REL}` };
  }

  const updated = [...stagedJson.map((item) => item.rel), SKILL_MD_REL];
  if (!opts.dryRun) {
    for (const item of stagedJson) writeJson(item.abs, item.data);
    writeFileSync(skillAbs, `${nextFm}${rest}`, "utf8");
  }
  return { ok: true, updated };
}

function parseBumpArgs(args) {
  let dryRun = false;
  let version = "";
  for (const arg of args) {
    if (arg === "--dry-run") {
      if (dryRun) throw new Error('Duplicate flag "--dry-run"');
      dryRun = true;
    } else if (arg.startsWith("--")) {
      throw new Error(`Unknown flag "${arg}"`);
    } else if (version) {
      throw new Error(`Unexpected extra argument "${arg}"`);
    } else {
      version = arg;
    }
  }
  if (!version) throw new Error("Missing target SemVer version <X.Y.Z>");
  return { version, dryRun };
}

if (isDirectRun(import.meta.url)) {
  try {
    const rootDir = repoRootFrom(import.meta.url, 1);
    const { version, dryRun } = parseBumpArgs(process.argv.slice(2));
    const result = bumpReleaseVersion(rootDir, version, { dryRun });
    if (!result.ok) {
      console.error(`release-bump: FAIL: ${result.error}`);
      console.error("Usage: npm run release:bump -- <X.Y.Z> [--dry-run]");
      process.exit(1);
    }
    console.log(
      `release-bump: ${dryRun ? "DRY-RUN" : "UPDATED"} v${version} across ${result.updated.length} files`,
    );
  } catch (err) {
    console.error(`release-bump: FAIL: ${err.message}`);
    console.error("Usage: npm run release:bump -- <X.Y.Z> [--dry-run]");
    process.exit(1);
  }
}
