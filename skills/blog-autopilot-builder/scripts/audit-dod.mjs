#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  FORBIDDEN_PERSONAL_ENTRIES,
  REQUIRED_PLUGIN_DIRS,
  REQUIRED_PLUGIN_FILES,
  REQUIRED_WORKSPACE_DIRS,
  checkManifestsAndConfigs,
  hasCompiledJs,
  safeLstat,
  scanPluginSecrets,
  stripBom,
} from "./lib/audit-checks.mjs";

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
    return {
      ok: false,
      workspaceRoot: "",
      pluginRoot: "",
      metrics: { skills: 0, agents: 0, rules: 0, alwaysOnRules: 0, alwaysOnTokens: 0 },
      errors: ["Workspace path must be non-empty"],
    };
  }
  const wRoot = resolve(workspaceRoot);
  const pRoot = join(wRoot, "plugins", "datalab-blog-autopilot");
  const errors = [];
  const metrics = { skills: 0, agents: 0, rules: 0, alwaysOnRules: 0, alwaysOnTokens: 0 };

  if (!existsSync(pRoot) || !safeLstat(pRoot)?.isDirectory()) {
    return { ok: false, workspaceRoot: wRoot, pluginRoot: pRoot, metrics, errors: [`Missing plugin bundle: ${pRoot}`] };
  }

  for (const wDir of REQUIRED_WORKSPACE_DIRS) {
    if (!safeLstat(join(wRoot, wDir))?.isDirectory()) {
      errors.push(`Missing required workspace directory in $W: ${wDir}/`);
    }
  }
  for (const pDir of REQUIRED_PLUGIN_DIRS) {
    if (!safeLstat(join(pRoot, pDir))?.isDirectory()) {
      errors.push(`Missing required directory in $P: ${pDir}/`);
    }
  }
  if (safeLstat(join(pRoot, "dist"))?.isDirectory() && !hasCompiledJs(join(pRoot, "dist"))) {
    errors.push("$P/dist/ must contain compiled JavaScript output (run npm run build first)");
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
