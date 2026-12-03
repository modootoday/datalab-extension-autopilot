#!/usr/bin/env node
import { existsSync, readdirSync, statSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { isDirectRun, isPathInside, isRealPathInside, isRegularFile, readJson, repoRootFrom } from "./lib/fs-utils.mjs";

const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
const isPlainObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isNonEmptyStr = (v) => typeof v === "string" && v.trim().length > 0;

function isInsideRoot(rootDir, candidate) {
  if (!isNonEmptyStr(candidate)) return false;
  if (isAbsolute(candidate) || /^[A-Za-z]:/.test(candidate) || candidate.startsWith("\\\\")) return false;
  return isPathInside(rootDir, resolve(rootDir, candidate));
}

function hasSkillEntry(dir) {
  if (!isDir(dir)) return false;
  return readdirSync(dir, { withFileTypes: true }).some(
    (d) => d.isDirectory() && isRegularFile(join(dir, d.name, "SKILL.md")),
  );
}

export const EXPECTED_PLUGIN_NAME = "datalab-extension-autopilot";
export const EXPECTED_MARKETPLACE_NAME = "datalab-autopilot";
export const FORBIDDEN_MARKETPLACE_NAMES = new Set(["modootoday"]);
export const DENIED_ROOT_KEYS = new Set([
  "trust", "includeTools", "excludeTools", "env", "cwd",
  "hooks", "commands", "agents", "alwaysAllow", "autoApprove", "mcpServers",
]);

const VERSIONED_MANIFESTS = [
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".codex-plugin/plugin.json",
  "gemini-extension.json",
];
const SKILLS_PATH_MANIFESTS = new Set([".claude-plugin/plugin.json", ".codex-plugin/plugin.json"]);
const ALL_MANIFESTS = [...VERSIONED_MANIFESTS, ".claude-plugin/marketplace.json", ".agents/plugins/marketplace.json"];

/**
 * Recursively find denied keys inside a manifest object.
 * @param {unknown} value
 * @param {string} at
 * @param {string[]} [found]
 * @returns {string[]}
 */
export function findDeniedKeys(value, at, found = []) {
  if (Array.isArray(value)) {
    value.forEach((item, idx) => findDeniedKeys(item, `${at}[${idx}]`, found));
    return found;
  }
  if (!isPlainObj(value)) return found;
  for (const [key, inner] of Object.entries(value)) {
    if (DENIED_ROOT_KEYS.has(key)) found.push(`${at}.${key}`);
    findDeniedKeys(inner, `${at}.${key}`, found);
  }
  return found;
}

/**
 * Validate all multi-host manifests in a repository root.
 * @param {string} rootDir
 * @param {{ tag?: string }} [opts]
 * @returns {{ ok: boolean, version: string, errors: string[] }}
 */
export function checkManifests(rootDir, opts = {}) {
  const errors = [];
  const pkgPath = join(rootDir, "package.json");
  if (!isRegularFile(pkgPath)) return { ok: false, version: "", errors: ["package.json is missing"] };
  let pkg;
  try {
    pkg = readJson(pkgPath);
  } catch (err) {
    return { ok: false, version: "", errors: [`invalid JSON in package.json: ${err.message}`] };
  }
  if (!isPlainObj(pkg)) return { ok: false, version: "", errors: ["package.json must contain a JSON object"] };
  const version = String(pkg.version ?? "");

  if (!/^\d+\.\d+\.\d+$/.test(version)) errors.push(`package.json version must be SemVer X.Y.Z (got "${version}")`);
  if ("tag" in opts && opts.tag !== `v${version}`) {
    errors.push(`release tag "${opts.tag ?? ""}" does not match package.json version v${version}`);
  }
  if (existsSync(join(rootDir, ".antigravity-plugin", "plugin.json"))) {
    errors.push(".antigravity-plugin/plugin.json must not coexist with root plugin.json (triggers Antigravity strict warning)");
  }

  const parsedMap = new Map();
  for (const rel of ALL_MANIFESTS) {
    const abs = join(rootDir, rel);
    if (!isRegularFile(abs)) {
      errors.push(`missing required manifest: ${rel}`);
      continue;
    }
    let data;
    try {
      data = readJson(abs);
    } catch (err) {
      errors.push(`invalid JSON in ${rel}: ${err.message}`);
      continue;
    }
    if (!isPlainObj(data)) {
      errors.push(`${rel} must contain a JSON object`);
      continue;
    }
    parsedMap.set(rel, data);
    for (const denied of findDeniedKeys(data, rel)) errors.push(`forbidden root manifest key: ${denied}`);
    if (VERSIONED_MANIFESTS.includes(rel)) validateVersionedManifest(rootDir, rel, data, version, errors);
  }

  validateMarketplaces(rootDir, parsedMap, version, errors);
  return { ok: errors.length === 0, version, errors };
}

function validateVersionedManifest(rootDir, rel, data, version, errors) {
  if (data.name !== EXPECTED_PLUGIN_NAME) errors.push(`${rel} name must be "${EXPECTED_PLUGIN_NAME}" (got "${data.name}")`);
  if (data.version !== version) errors.push(`${rel} version ${data.version} != package.json ${version}`);
  if (SKILLS_PATH_MANIFESTS.has(rel)) {
    const absSkills = isInsideRoot(rootDir, data.skills) ? resolve(rootDir, data.skills) : "";
    if (!absSkills || absSkills === resolve(rootDir) || !isRealPathInside(rootDir, absSkills) || !hasSkillEntry(absSkills)) {
      errors.push(`${rel} requires existing in-repo skills directory containing <slug>/SKILL.md (got "${data.skills ?? ""}")`);
    }
  }
  if (rel === "plugin.json") {
    if ("skills" in data) {
      errors.push('plugin.json must not declare "skills" under Agent Plugins 1.0.0 schema (skills/<name>/SKILL.md auto-loads)');
    }
    const logoAbs = isInsideRoot(rootDir, data.logo) ? resolve(rootDir, data.logo) : "";
    if (!logoAbs || !isRegularFile(logoAbs) || !isRealPathInside(rootDir, logoAbs)) {
      errors.push(`${rel} logo file not found inside repo: ${data.logo ?? ""}`);
    }
    const prompts = data.suggestedPrompts;
    if (!Array.isArray(prompts) || prompts.length < 1 || prompts.length > 3 || prompts.some((s) => !isNonEmptyStr(s))) {
      errors.push(`${rel} requires 1..3 non-empty suggestedPrompts`);
    }
  }
  if (rel === ".claude-plugin/plugin.json" && !isNonEmptyStr(data.author?.name)) {
    errors.push(`${rel} should specify non-empty author.name`);
  }
  if (rel === ".codex-plugin/plugin.json" && isPlainObj(data.interface)) {
    for (const iconKey of ["logo", "composerIcon"]) {
      if (data.interface[iconKey] !== undefined) {
        const iconAbs = isInsideRoot(rootDir, data.interface[iconKey]) ? resolve(rootDir, data.interface[iconKey]) : "";
        if (!iconAbs || !isRegularFile(iconAbs) || !isRealPathInside(rootDir, iconAbs)) {
          errors.push(`${rel} interface.${iconKey} file not found inside repo: ${data.interface[iconKey] ?? ""}`);
        }
      }
    }
  }
  if (rel === "gemini-extension.json" && data.contextFileName !== undefined) {
    const ctxAbs = isInsideRoot(rootDir, data.contextFileName) ? resolve(rootDir, data.contextFileName) : "";
    if (!ctxAbs || !isRegularFile(ctxAbs) || !isRealPathInside(rootDir, ctxAbs)) {
      errors.push(`${rel} contextFileName file not found inside repo: ${data.contextFileName ?? ""}`);
    }
  }
}

function validateMarketplaceEntries(rootDir, rel, mp, version, kind, errors) {
  if (!Array.isArray(mp.plugins) || mp.plugins.length === 0) {
    errors.push(`${rel} plugins must be a non-empty array`);
    return;
  }
  const seen = new Set();
  for (const [idx, entry] of mp.plugins.entries()) {
    if (!isPlainObj(entry) || !isNonEmptyStr(entry.name)) {
      errors.push(`${rel} plugins[${idx}] must be an object with non-empty name`);
      continue;
    }
    if (seen.has(entry.name)) errors.push(`${rel} duplicate plugin entry "${entry.name}"`);
    seen.add(entry.name);
    if (entry.version !== version) errors.push(`${rel} plugins[${idx}] (${entry.name}) version ${entry.version} != ${version}`);
    if (kind === "claude") {
      if (!isNonEmptyStr(entry.author?.name)) errors.push(`${rel} plugins[${idx}] requires non-empty author.name`);
      const srcAbs = isInsideRoot(rootDir, entry.source) ? resolve(rootDir, entry.source) : "";
      if (!srcAbs || !isDir(srcAbs) || !isRealPathInside(rootDir, srcAbs)) {
        errors.push(`${rel} plugins[${idx}] requires valid in-repo source directory (got "${entry.source ?? ""}")`);
      }
    } else if (!isPlainObj(entry.source) || !isNonEmptyStr(entry.source.source) || !isPlainObj(entry.policy) || !isNonEmptyStr(entry.policy.installation)) {
      errors.push(`${rel} plugins[${idx}] requires Codex source & policy objects`);
    } else if (entry.source.source === "local") {
      const srcAbs = isInsideRoot(rootDir, entry.source.path) ? resolve(rootDir, entry.source.path) : "";
      if (!srcAbs || !isDir(srcAbs) || !isRealPathInside(rootDir, srcAbs)) {
        errors.push(`${rel} plugins[${idx}] local source directory invalid or escapes repo: "${entry.source.path ?? ""}"`);
      }
    } else if (!isNonEmptyStr(entry.source.url) && !isNonEmptyStr(entry.source.repo)) {
      errors.push(`${rel} plugins[${idx}] non-local Codex source requires url or repo`);
    }
  }
  if (!seen.has(EXPECTED_PLUGIN_NAME)) errors.push(`${rel} missing plugin "${EXPECTED_PLUGIN_NAME}"`);
}

function validateMarketplaces(rootDir, parsedMap, version, errors) {
  const claudeMp = parsedMap.get(".claude-plugin/marketplace.json");
  if (claudeMp) {
    if (FORBIDDEN_MARKETPLACE_NAMES.has(claudeMp.name) || claudeMp.name !== EXPECTED_MARKETPLACE_NAME) {
      errors.push(`.claude-plugin/marketplace.json name must be "${EXPECTED_MARKETPLACE_NAME}" (got "${claudeMp.name}")`);
    }
    validateMarketplaceEntries(rootDir, ".claude-plugin/marketplace.json", claudeMp, version, "claude", errors);
  }
  const codexMp = parsedMap.get(".agents/plugins/marketplace.json");
  if (codexMp) {
    if (FORBIDDEN_MARKETPLACE_NAMES.has(codexMp.name) || codexMp.name !== EXPECTED_MARKETPLACE_NAME) {
      errors.push(`.agents/plugins/marketplace.json name must be "${EXPECTED_MARKETPLACE_NAME}" (got "${codexMp.name}")`);
    }
    if (!isNonEmptyStr(codexMp.interface?.displayName)) {
      errors.push(".agents/plugins/marketplace.json requires non-empty interface.displayName for Codex CLI");
    }
    validateMarketplaceEntries(rootDir, ".agents/plugins/marketplace.json", codexMp, version, "codex", errors);
  }
}

function parseCliOpts(args) {
  if (args.length === 0) return {};
  if (args.length === 1 && args[0].startsWith("--tag=")) return { tag: args[0].slice(6) };
  if (args.length === 2 && args[0] === "--tag" && !args[1].startsWith("--")) return { tag: args[1] };
  throw new Error("Usage: node scripts/check-manifests.mjs [--tag <vX.Y.Z>]");
}

if (isDirectRun(import.meta.url)) {
  try {
    const rootDir = repoRootFrom(import.meta.url, 1);
    const result = checkManifests(rootDir, parseCliOpts(process.argv.slice(2)));
    if (!result.ok) {
      for (const err of result.errors) console.error(`check-manifests: FAIL: ${err}`);
      process.exit(1);
    }
    console.log(`check-manifests: PASS (${ALL_MANIFESTS.length} manifests agree at v${result.version})`);
  } catch (err) {
    console.error(`check-manifests: FAIL: ${err.message}`);
    process.exit(1);
  }
}
