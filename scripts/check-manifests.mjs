#!/usr/bin/env node
import { existsSync, statSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { isDirectRun, readJson, repoRootFrom } from "./lib/fs-utils.mjs";

const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
const isFile = (p) => existsSync(p) && statSync(p).isFile();

function isInsideRoot(rootDir, candidate) {
  if (typeof candidate !== "string" || !candidate.trim()) return false;
  const abs = resolve(rootDir, candidate);
  const rel = relative(rootDir, abs).replace(/\\/g, "/");
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

export const EXPECTED_PLUGIN_NAME = "datalab-extension-autopilot";
export const EXPECTED_MARKETPLACE_NAME = "datalab-autopilot";
export const FORBIDDEN_MARKETPLACE_NAMES = new Set(["modootoday"]);
export const DENIED_ROOT_KEYS = new Set([
  "trust",
  "includeTools",
  "excludeTools",
  "env",
  "cwd",
  "hooks",
  "commands",
  "agents",
  "alwaysAllow",
  "autoApprove",
  "mcpServers",
]);

const VERSIONED_MANIFESTS = [
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".codex-plugin/plugin.json",
  "gemini-extension.json",
];

const SKILLS_PATH_MANIFESTS = new Set([
  ".claude-plugin/plugin.json",
  ".codex-plugin/plugin.json",
]);

const ALL_MANIFESTS = [
  ...VERSIONED_MANIFESTS,
  ".claude-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
];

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
  if (value === null || typeof value !== "object") return found;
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
  if (!existsSync(pkgPath)) {
    return { ok: false, version: "", errors: ["package.json is missing"] };
  }
  let pkg;
  try {
    pkg = readJson(pkgPath);
  } catch (err) {
    return { ok: false, version: "", errors: [`invalid JSON in package.json: ${err.message}`] };
  }
  const version = String(pkg?.version ?? "");

  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    errors.push(`package.json version must be SemVer X.Y.Z (got "${version}")`);
  }
  if ("tag" in opts && opts.tag !== `v${version}`) {
    errors.push(`release tag "${opts.tag ?? ""}" does not match package.json version v${version}`);
  }
  if (existsSync(join(rootDir, ".antigravity-plugin", "plugin.json"))) {
    errors.push(".antigravity-plugin/plugin.json must not coexist with root plugin.json (triggers Antigravity strict warning)");
  }

  const parsedMap = new Map();
  for (const rel of ALL_MANIFESTS) {
    const abs = join(rootDir, rel);
    if (!existsSync(abs)) {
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
    parsedMap.set(rel, data);
    for (const denied of findDeniedKeys(data, rel)) {
      errors.push(`forbidden root manifest key: ${denied}`);
    }
    if (VERSIONED_MANIFESTS.includes(rel)) {
      validateVersionedManifest(rootDir, rel, data, version, errors);
    }
  }

  validateMarketplaces(rootDir, parsedMap, version, errors);
  return { ok: errors.length === 0, version, errors };
}

function validateVersionedManifest(rootDir, rel, data, version, errors) {
  if (data.name !== EXPECTED_PLUGIN_NAME) {
    errors.push(`${rel} name must be "${EXPECTED_PLUGIN_NAME}" (got "${data.name}")`);
  }
  if (data.version !== version) {
    errors.push(`${rel} version ${data.version} != package.json ${version}`);
  }
  if (SKILLS_PATH_MANIFESTS.has(rel)) {
    if (!isInsideRoot(rootDir, data.skills) || !isDir(resolve(rootDir, data.skills))) {
      errors.push(`${rel} requires existing in-repo skills directory path (got "${data.skills ?? ""}")`);
    }
  }
  if (rel === "plugin.json") {
    if ("skills" in data) {
      errors.push('plugin.json must not declare "skills" under Agent Plugins 1.0.0 schema (skills/<name>/SKILL.md auto-loads)');
    }
    if (!isInsideRoot(rootDir, data.logo) || !isFile(resolve(rootDir, data.logo))) {
      errors.push(`${rel} logo file not found inside repo: ${data.logo ?? ""}`);
    }
    const prompts = data.suggestedPrompts;
    if (!Array.isArray(prompts) || prompts.length < 1 || prompts.length > 3 || prompts.some((s) => typeof s !== "string" || !s.trim())) {
      errors.push(`${rel} requires 1..3 non-empty suggestedPrompts`);
    }
  }
  if (rel === ".claude-plugin/plugin.json" && !data.author?.name) {
    errors.push(`${rel} should specify author.name`);
  }
}

function validateMarketplaces(rootDir, parsedMap, version, errors) {
  const claudeMp = parsedMap.get(".claude-plugin/marketplace.json");
  if (claudeMp) {
    if (FORBIDDEN_MARKETPLACE_NAMES.has(claudeMp.name) || claudeMp.name !== EXPECTED_MARKETPLACE_NAME) {
      errors.push(`.claude-plugin/marketplace.json name must be "${EXPECTED_MARKETPLACE_NAME}" (got "${claudeMp.name}")`);
    }
    const entry = Array.isArray(claudeMp.plugins) ? claudeMp.plugins.find((p) => p?.name === EXPECTED_PLUGIN_NAME) : null;
    if (!entry) {
      errors.push(`.claude-plugin/marketplace.json missing plugin "${EXPECTED_PLUGIN_NAME}"`);
    } else {
      if (entry.version !== version) errors.push(`.claude-plugin/marketplace.json plugin version ${entry.version} != ${version}`);
      if (!entry.author?.name) errors.push(".claude-plugin/marketplace.json plugin entry requires author.name");
      if (!isInsideRoot(rootDir, entry.source) || !isDir(resolve(rootDir, entry.source))) {
        errors.push(`.claude-plugin/marketplace.json requires valid in-repo source directory (got "${entry.source ?? ""}")`);
      }
    }
  }

  const codexMp = parsedMap.get(".agents/plugins/marketplace.json");
  if (codexMp) {
    if (FORBIDDEN_MARKETPLACE_NAMES.has(codexMp.name) || codexMp.name !== EXPECTED_MARKETPLACE_NAME) {
      errors.push(`.agents/plugins/marketplace.json name must be "${EXPECTED_MARKETPLACE_NAME}" (got "${codexMp.name}")`);
    }
    if (!codexMp.interface?.displayName) {
      errors.push(".agents/plugins/marketplace.json requires interface.displayName for Codex CLI");
    }
    const entry = Array.isArray(codexMp.plugins) ? codexMp.plugins.find((p) => p?.name === EXPECTED_PLUGIN_NAME) : null;
    if (!entry) {
      errors.push(`.agents/plugins/marketplace.json missing plugin "${EXPECTED_PLUGIN_NAME}"`);
    } else {
      if (entry.version !== version) errors.push(`.agents/plugins/marketplace.json plugin version ${entry.version} != ${version}`);
      if (!entry.source?.source || !entry.policy?.installation) {
        errors.push(".agents/plugins/marketplace.json plugin entry requires Codex source & policy objects");
      } else if (
        entry.source.source === "local" &&
        (!isInsideRoot(rootDir, entry.source.path) || !isDir(resolve(rootDir, entry.source.path)))
      ) {
        errors.push(`.agents/plugins/marketplace.json local source directory invalid or escapes repo: "${entry.source.path ?? ""}"`);
      }
    }
  }
}

if (isDirectRun(import.meta.url)) {
  const rootDir = repoRootFrom(import.meta.url, 1);
  const eqArg = process.argv.find((a) => a.startsWith("--tag="));
  const tagIdx = process.argv.indexOf("--tag");
  const hasTagFlag = eqArg !== undefined || tagIdx !== -1;
  const tagArg = eqArg ? eqArg.slice(6) : tagIdx !== -1 ? process.argv[tagIdx + 1] : undefined;
  const result = checkManifests(rootDir, hasTagFlag ? { tag: tagArg ?? "" } : {});
  if (!result.ok) {
    for (const err of result.errors) console.error(`check-manifests: FAIL: ${err}`);
    process.exit(1);
  }
  console.log(`check-manifests: PASS (${ALL_MANIFESTS.length} manifests agree at v${result.version})`);
}
