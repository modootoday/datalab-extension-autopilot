#!/usr/bin/env node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { countLines, findSymlinks, isDirectRun, isRegularFile, readJson, repoRootFrom, walkFiles } from "./lib/fs-utils.mjs";
import { scaffoldWorkspace } from "../skills/blog-autopilot-builder/scripts/scaffold-workspace.mjs";

const MAX_TEMPLATE_CODE_LINES = 250;
const MAX_CORE_SKELETON_FILES = 30;
const VERSIONED_TEMPLATE_JSONS = [
  "template-manifest.json",
  "package.json",
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json",
  ".codex-plugin/plugin.json",
  "gemini-extension.json",
];

/**
 * Validate the minimal v2 core-skeleton-only starter bundle, version parity, scaffolding, and upgrade-safe preservation.
 * @param {string} rootDir
 */
export function checkTemplates(rootDir) {
  const errors = [];
  const templateRoot = join(rootDir, "templates", "datalab-blog-autopilot");
  const manifestPath = join(templateRoot, "template-manifest.json");
  if (!isRegularFile(manifestPath)) {
    return { ok: false, fileCount: 0, errors: ["missing templates/datalab-blog-autopilot/template-manifest.json"] };
  }

  let pkgVersion = "";
  let manifest;
  try {
    pkgVersion = String(readJson(join(rootDir, "package.json"))?.version ?? "");
    manifest = readJson(manifestPath);
  } catch (err) {
    return { ok: false, fileCount: 0, errors: [`invalid JSON in template metadata: ${err.message}`] };
  }

  if (manifest.ownership !== "core-skeleton-only") {
    errors.push('template-manifest.json must declare ownership: "core-skeleton-only"');
  }
  for (const rel of VERSIONED_TEMPLATE_JSONS) {
    const abs = join(templateRoot, rel);
    if (!isRegularFile(abs)) {
      errors.push(`versioned template manifest missing: ${rel}`);
      continue;
    }
    try {
      const parsed = readJson(abs);
      const v = rel === ".claude-plugin/marketplace.json" ? parsed?.plugins?.[0]?.version : parsed?.version;
      if (v !== pkgVersion) errors.push(`${rel} version "${v}" !== package.json "${pkgVersion}"`);
    } catch (err) {
      errors.push(`invalid JSON in ${rel}: ${err.message}`);
    }
  }
  for (const link of findSymlinks(templateRoot)) {
    errors.push(`symlink forbidden in template bundle: ${link}`);
  }

  const listed = Array.isArray(manifest.files) ? manifest.files : [];
  if (listed.length === 0 || listed.length > MAX_CORE_SKELETON_FILES) {
    errors.push(`template-manifest.json files count must be 1..${MAX_CORE_SKELETON_FILES} (got ${listed.length})`);
  }
  for (const rel of listed) {
    if (!isRegularFile(join(templateRoot, rel))) {
      errors.push(`template-manifest.json listed file missing: ${rel}`);
    }
  }
  const listedSet = new Set(listed);
  for (const abs of walkFiles(templateRoot)) {
    const rel = abs.slice(templateRoot.length + 1).replace(/\\/g, "/");
    if (rel !== "template-manifest.json" && !listedSet.has(rel)) {
      errors.push(`unlisted file in template bundle (update template-manifest.json): ${rel}`);
    }
    if (/\.(ts|mjs|js)$/i.test(rel)) {
      const lines = countLines(abs);
      if (lines > MAX_TEMPLATE_CODE_LINES) errors.push(`template module ${rel} has ${lines} lines (max ${MAX_TEMPLATE_CODE_LINES})`);
    }
    if (rel.endsWith(".json")) {
      try {
        JSON.parse(readFileSync(abs, "utf8").replace(/^\uFEFF/, ""));
      } catch (err) {
        errors.push(`invalid JSON in template file ${rel}: ${err.message}`);
      }
    }
  }

  // End-to-end core scaffold + upgrade-safe preservation check
  const tmpOuter = mkdtempSync(join(tmpdir(), "autopilot-tpl-check-"));
  const ws = join(tmpOuter, "ws");
  const fakeHome = join(tmpOuter, "home");
  mkdirSync(fakeHome, { recursive: true });
  try {
    const first = scaffoldWorkspace({ workspaceRoot: ws, runnerType: "codex-cli", tierBMode: "read_prep_manual_confirm", homeDir: fakeHome, templateRoot });
    if (!first.ok) errors.push("scaffoldWorkspace initial run failed");

    // Verify user-owned rules, skills, package.json deps/scripts, hooks, governance Tier-B, profiles, PAUSE_ALL, notify-secrets survive --upgrade-safe
    const agentsRulePath = join(first.pluginRoot, "rules", "AGENTS.md");
    writeFileSync(agentsRulePath, `${readFileSync(agentsRulePath, "utf8")}\n<!-- user-custom -->\n`);
    writeFileSync(join(first.pluginRoot, "rules", "custom-user.md"), "# Custom Rule\n");
    const tplPkg = JSON.parse(readFileSync(join(first.pluginRoot, "package.json"), "utf8"));
    tplPkg.dependencies = { zod: "^3.24.0" };
    tplPkg.scripts["custom-op"] = "echo ok";
    writeFileSync(join(first.pluginRoot, "package.json"), `${JSON.stringify(tplPkg, null, 2)}\n`);
    const hooksPath = join(first.pluginRoot, "src", "hooks", "policy-hooks.ts");
    writeFileSync(hooksPath, `${readFileSync(hooksPath, "utf8")}\n// user-hook-ext\n`);
    const govObj = JSON.parse(readFileSync(join(first.pluginRoot, "governance.json"), "utf8"));
    govObj.egressPolicy.allowedWebhookHosts.push("hooks.example.com");
    writeFileSync(join(first.pluginRoot, "governance.json"), `${JSON.stringify(govObj, null, 2)}\n`);
    mkdirSync(join(first.pluginRoot, "skills", "blog-write"), { recursive: true });
    writeFileSync(join(first.pluginRoot, "skills", "blog-write", "SKILL.md"), "# User Skill\n");
    mkdirSync(join(ws, "profiles", "demo"), { recursive: true });
    writeFileSync(join(ws, "profiles", "demo", "profile.json"), '{"blogId":"demo"}\n');
    writeFileSync(join(ws, ".runtime", "notify-secrets.json"), '{"schemaVersion":1,"telegram":null}\n');
    writeFileSync(join(ws, ".runtime", "PAUSE_ALL.json"), '{"schemaVersion":1,"paused":false,"source":"cli"}\n');

    scaffoldWorkspace({ workspaceRoot: ws, upgradeSafe: true, homeDir: fakeHome, templateRoot });
    const upgradedPkg = JSON.parse(readFileSync(join(first.pluginRoot, "package.json"), "utf8"));
    const upgradedGov = JSON.parse(readFileSync(join(first.pluginRoot, "governance.json"), "utf8"));
    if (
      !readFileSync(agentsRulePath, "utf8").includes("<!-- user-custom -->") ||
      !existsSync(join(first.pluginRoot, "rules", "custom-user.md")) ||
      upgradedPkg.dependencies?.zod !== "^3.24.0" ||
      upgradedPkg.scripts?.["custom-op"] !== "echo ok" ||
      upgradedPkg.version !== pkgVersion ||
      !readFileSync(hooksPath, "utf8").includes("// user-hook-ext") ||
      upgradedGov.hostHookMatrix?.tierB?.enforcementMode !== "read_prep_manual_confirm" ||
      !upgradedGov.egressPolicy?.allowedWebhookHosts?.includes("hooks.example.com") ||
      !existsSync(join(first.pluginRoot, "skills", "blog-write", "SKILL.md")) ||
      !existsSync(join(ws, "profiles", "demo", "profile.json")) ||
      !existsSync(join(ws, ".runtime", "notify-secrets.json")) ||
      JSON.parse(readFileSync(join(ws, ".runtime", "PAUSE_ALL.json"), "utf8")).paused !== false
    ) {
      errors.push("scaffoldWorkspace --upgrade-safe failed to preserve user-owned layers or config");
    }
  } catch (err) {
    errors.push(`scaffoldWorkspace check threw: ${err.message}`);
  } finally {
    rmSync(tmpOuter, { recursive: true, force: true });
  }

  return { ok: errors.length === 0, fileCount: listed.length, errors };
}

if (isDirectRun(import.meta.url)) {
  if (process.argv.length > 2) {
    console.error("check-templates: FAIL: unexpected arguments (usage: node scripts/check-templates.mjs)");
    process.exit(1);
  }
  const rootDir = repoRootFrom(import.meta.url, 1);
  const res = checkTemplates(rootDir);
  if (!res.ok) {
    for (const err of res.errors) console.error(`check-templates: FAIL: ${err}`);
    process.exit(1);
  }
  console.log(`check-templates: PASS (${res.fileCount} core skeleton files verified)`);
}
