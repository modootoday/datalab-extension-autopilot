#!/usr/bin/env node
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ALLOWED_PLUGIN_FIELDS = new Set([
  "$schema", "name", "displayName", "version", "description", "logo",
  "suggestedPrompts", "author", "homepage", "repository", "license", "keywords",
]);
const FORBIDDEN_PERSONAL_ENTRIES = [
  "drafts", "board", "profiles", "reports", "backups", ".runtime", ".datalab-workspace.local.json", ".env",
];
const REQUIRED_PLUGIN_FILES = [
  "plugin.json", ".claude-plugin/plugin.json", "mcp_config.json", "hooks.json", "governance.json",
  "hooks/policy-hook-entry.mjs", "rules/AGENTS.md", "docs/INSTALL_GUIDE.md",
  "docs/TROUBLESHOOTING.md", "docs/ROLLBACK_GUIDE.md", "assets/logo.svg", "spec.toml",
];
const SECRET_RES = [
  /\bNID_AUT\s*[:=]\s*["']?[A-Za-z0-9+/=]{12,}/,
  /\bNID_SES\s*[:=]\s*["']?[A-Za-z0-9+/=]{12,}/,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  /\bsk-[A-Za-z0-9_-]{24,}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];
const SCAN_EXT_RE = /\.(md|json|mjs|js|ts|yml|yaml|toml|sh|ps1|svg|txt)$/i;
const MAX_SCAN_DEPTH = 32;
const stripBom = (s) => s.replace(/^\uFEFF/, "");

function safeLstat(absPath) {
  try {
    return lstatSync(absPath);
  } catch {
    return null;
  }
}

/**
 * Estimate CJK-weighted tokens: ceil(asciiBytes/4 + nonAsciiChars*1.3).
 * @param {string} text
 */
export function estimateCjkTokens(text) {
  let ascii = 0;
  let nonAscii = 0;
  for (const ch of text) {
    if (ch.codePointAt(0) <= 0x7f) ascii += 1;
    else nonAscii += 1;
  }
  return Math.ceil(ascii / 4 + nonAscii * 1.3);
}

/**
 * Audit a generated datalab-blog-autopilot workspace ($W) and plugin ($P).
 * @param {string} workspaceRoot
 */
export function auditGeneratedWorkspace(workspaceRoot) {
  if (typeof workspaceRoot !== "string" || !workspaceRoot.trim()) {
    return { ok: false, workspaceRoot: "", pluginRoot: "", metrics: { skills: 0, agents: 0, rules: 0, alwaysOnRules: 0, alwaysOnTokens: 0 }, errors: ["Workspace path must be non-empty"] };
  }
  const wRoot = resolve(workspaceRoot);
  const pRoot = join(wRoot, "plugins", "datalab-blog-autopilot");
  const errors = [];
  const metrics = { skills: 0, agents: 0, rules: 0, alwaysOnRules: 0, alwaysOnTokens: 0 };

  if (!existsSync(pRoot) || !safeLstat(pRoot)?.isDirectory()) {
    return { ok: false, workspaceRoot: wRoot, pluginRoot: pRoot, metrics, errors: [`Missing plugin bundle: ${pRoot}`] };
  }

  for (const rel of REQUIRED_PLUGIN_FILES) {
    const st = safeLstat(join(pRoot, rel));
    if (!st || !st.isFile()) errors.push(`Missing required file in $P: ${rel}`);
  }
  for (const personal of FORBIDDEN_PERSONAL_ENTRIES) {
    if (safeLstat(join(pRoot, personal))) {
      errors.push(`Personal/runtime entry must not exist inside $P: ${personal}`);
    }
  }

  checkManifestsAndConfigs(pRoot, errors);
  checkRulesAndBudgets(pRoot, metrics, errors);
  checkCollections(pRoot, metrics, errors);
  scanPluginSecrets(pRoot, errors, 0);

  return { ok: errors.length === 0, workspaceRoot: wRoot, pluginRoot: pRoot, metrics, errors };
}

function readJsonStrict(absPath, label, errors) {
  const st = safeLstat(absPath);
  if (!st || !st.isFile()) return null;
  try {
    const parsed = JSON.parse(stripBom(readFileSync(absPath, "utf8")));
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      errors.push(`${label} must be a JSON object`);
      return null;
    }
    return parsed;
  } catch (err) {
    errors.push(`Invalid JSON in ${label}: ${err.message}`);
    return null;
  }
}

function checkManifestsAndConfigs(pRoot, errors) {
  const plugin = readJsonStrict(join(pRoot, "plugin.json"), "$P/plugin.json", errors);
  if (plugin) {
    if (plugin.name !== "datalab-blog-autopilot") {
      errors.push(`$P/plugin.json name must be "datalab-blog-autopilot" (got "${plugin.name}")`);
    }
    if (!/^\d+\.\d+\.\d+$/.test(String(plugin.version ?? ""))) {
      errors.push(`$P/plugin.json requires SemVer version (got "${plugin.version ?? ""}")`);
    }
    const logoStr = typeof plugin.logo === "string" ? plugin.logo.trim() : "";
    const logoUnsafe = !logoStr || isAbsolute(logoStr) || /^[A-Za-z]:/.test(logoStr) || logoStr.startsWith("\\\\");
    const logoAbs = logoUnsafe ? "" : resolve(pRoot, logoStr);
    const logoRel = logoAbs ? relative(pRoot, logoAbs).replace(/\\/g, "/") : "";
    const logoSt = logoAbs ? safeLstat(logoAbs) : null;
    let logoRealOk = false;
    if (!logoUnsafe && logoSt?.isFile()) {
      try {
        const realRel = relative(realpathSync(pRoot), realpathSync(logoAbs)).replace(/\\/g, "/");
        logoRealOk = Boolean(realRel) && !realRel.startsWith("..") && !isAbsolute(realRel) && !/^[A-Za-z]:/.test(realRel);
      } catch {
        logoRealOk = false;
      }
    }
    if (logoUnsafe || !logoRel || logoRel.startsWith("..") || isAbsolute(logoRel) || /^[A-Za-z]:/.test(logoRel) || !logoRealOk) {
      errors.push(`$P/plugin.json requires valid in-bundle logo file (got "${plugin.logo ?? ""}")`);
    }
    const prompts = plugin.suggestedPrompts;
    if (!Array.isArray(prompts) || prompts.length < 1 || prompts.length > 3 || prompts.some((s) => typeof s !== "string" || !s.trim())) {
      errors.push("$P/plugin.json requires suggestedPrompts array (1..3 non-empty items)");
    }
    for (const key of Object.keys(plugin)) {
      if (!ALLOWED_PLUGIN_FIELDS.has(key)) errors.push(`Disallowed top-level field in $P/plugin.json: ${key}`);
    }
  }

  const claude = readJsonStrict(join(pRoot, ".claude-plugin", "plugin.json"), "$P/.claude-plugin/plugin.json", errors);
  if (claude && claude.name !== "datalab-blog-autopilot") {
    errors.push('$P/.claude-plugin/plugin.json name must be "datalab-blog-autopilot"');
  }
  const mcp = readJsonStrict(join(pRoot, "mcp_config.json"), "$P/mcp_config.json", errors);
  if (mcp && (!mcp.mcpServers || typeof mcp.mcpServers !== "object" || Array.isArray(mcp.mcpServers) || Object.keys(mcp.mcpServers).length === 0)) {
    errors.push("$P/mcp_config.json must declare non-empty mcpServers object");
  }
  const hooks = readJsonStrict(join(pRoot, "hooks.json"), "$P/hooks.json", errors);
  if (hooks && Object.keys(hooks).length === 0) errors.push("$P/hooks.json must not be empty {}");
  const gov = readJsonStrict(join(pRoot, "governance.json"), "$P/governance.json", errors);
  if (gov && Object.keys(gov).length === 0) errors.push("$P/governance.json must not be empty {}");
}

function checkRulesAndBudgets(pRoot, metrics, errors) {
  const agentsMd = join(pRoot, "rules", "AGENTS.md");
  const agentsSt = safeLstat(agentsMd);
  if (agentsSt?.isFile()) {
    if (agentsSt.size > 6000) errors.push(`$P/rules/AGENTS.md exceeds 6,000B (${agentsSt.size}B)`);
    const text = stripBom(readFileSync(agentsMd, "utf8")).replace(/\r\n/g, "\n");
    if (/^---[ \t]*\n/.test(text)) errors.push("$P/rules/AGENTS.md must not have YAML frontmatter");
    metrics.alwaysOnTokens += estimateCjkTokens(text);
  }
  const rulesDir = join(pRoot, "rules");
  if (!safeLstat(rulesDir)?.isDirectory()) return;
  const entries = readdirSync(rulesDir, { withFileTypes: true }).filter((d) => d.name.endsWith(".md") && d.name !== "AGENTS.md");
  for (const entry of entries) {
    const abs = join(rulesDir, entry.name);
    if (entry.isSymbolicLink() || !entry.isFile()) {
      errors.push(`Invalid non-file rule entry in $P/rules/${entry.name}`);
      continue;
    }
    metrics.rules += 1;
    const st = safeLstat(abs);
    if (!st) continue;
    if (st.size > 24000) errors.push(`Rule $P/rules/${entry.name} exceeds 24,000B (${st.size}B)`);
    const txt = stripBom(readFileSync(abs, "utf8")).replace(/\r\n/g, "\n");
    const open = /^---[ \t]*\n/.exec(txt);
    const fmEnd = open ? /\n---[ \t]*(?:\n|$)/.exec(txt.slice(open[0].length - 1)) : null;
    const fm = open && fmEnd ? txt.slice(open[0].length, open[0].length - 1 + fmEnd.index) : "";
    if (/^\s*(?:always_on|alwaysOn):\s*true\b/im.test(fm)) {
      metrics.alwaysOnRules += 1;
      if (st.size > 1500) errors.push(`alwaysOn core rule $P/rules/${entry.name} exceeds 1,500B (${st.size}B)`);
      metrics.alwaysOnTokens += estimateCjkTokens(txt);
    }
  }
  if (metrics.rules < 9) errors.push(`Expected >=9 rule files in $P/rules/ (found ${metrics.rules})`);
  if (metrics.alwaysOnRules > 4) errors.push(`Too many alwaysOn core rules (${metrics.alwaysOnRules} > 4)`);
  if (metrics.alwaysOnTokens > 6000) {
    errors.push(`Total alwaysOn CJK-weighted tokens ${metrics.alwaysOnTokens} exceeds 6,000 cap`);
  }
}

function checkCollections(pRoot, metrics, errors) {
  const skillsDir = join(pRoot, "skills");
  if (safeLstat(skillsDir)?.isDirectory()) {
    metrics.skills = readdirSync(skillsDir, { withFileTypes: true }).filter(
      (d) => d.isDirectory() && safeLstat(join(skillsDir, d.name, "SKILL.md"))?.isFile(),
    ).length;
  }
  if (metrics.skills < 11) errors.push(`Expected >=11 skills with SKILL.md in $P/skills/ (found ${metrics.skills})`);

  const agentsDir = join(pRoot, "agents");
  if (safeLstat(agentsDir)?.isDirectory()) {
    metrics.agents = readdirSync(agentsDir, { withFileTypes: true }).filter((d) => d.isFile() && d.name.endsWith(".md")).length;
  }
  if (metrics.agents < 5) errors.push(`Expected >=5 SoD agents in $P/agents/ (found ${metrics.agents})`);
}

function scanPluginSecrets(dir, errors, depth) {
  if (!safeLstat(dir)?.isDirectory()) return;
  if (depth > MAX_SCAN_DEPTH) {
    errors.push(`Directory nesting exceeds max depth (${MAX_SCAN_DEPTH}) during secret scan: ${dir}`);
    return;
  }
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "dist"].includes(entry.name)) continue;
    const abs = join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      errors.push(`Symbolic link forbidden inside $P: ${abs}`);
      continue;
    }
    if (entry.isDirectory()) scanPluginSecrets(abs, errors, depth + 1);
    else if (entry.isFile() && (SCAN_EXT_RE.test(entry.name) || entry.name.startsWith(".env"))) {
      const txt = readFileSync(abs, "utf8");
      for (const re of SECRET_RES) {
        if (re.test(txt)) errors.push(`Secret pattern detected in ${abs}`);
      }
    }
  }
}

function parseWorkspaceArg(args) {
  if (args.length === 1 && args[0].startsWith("--workspace=")) {
    const val = args[0].slice("--workspace=".length);
    if (val.trim()) return val;
  }
  if (args.length === 2 && args[0] === "--workspace" && !args[1].startsWith("--") && args[1].trim()) {
    return args[1];
  }
  return null;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const ws = parseWorkspaceArg(process.argv.slice(2));
  if (!ws) {
    console.error("Usage: node audit-dod.mjs --workspace <W>");
    process.exit(1);
  }
  const result = auditGeneratedWorkspace(ws);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exit(1);
}
