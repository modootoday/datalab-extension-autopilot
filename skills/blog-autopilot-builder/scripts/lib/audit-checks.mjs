import { lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";

export const ALLOWED_PLUGIN_FIELDS = new Set([
  "$schema", "name", "displayName", "version", "description", "logo",
  "suggestedPrompts", "author", "homepage", "repository", "license", "keywords",
]);
export const REQUIRED_WORKSPACE_DIRS = [
  "drafts", "board", "profiles", "reports", "docs", "backups", ".runtime",
];
export const FORBIDDEN_PERSONAL_ENTRIES = [
  "drafts", "board", "profiles", "reports", "backups", ".runtime", ".datalab-workspace.local.json", ".env",
];
export const REQUIRED_PLUGIN_DIRS = ["src", "dist", "tests"];
export const REQUIRED_PLUGIN_FILES = [
  "plugin.json", ".claude-plugin/plugin.json", ".claude-plugin/marketplace.json", ".codex-plugin/plugin.json",
  "mcp_config.json", "hooks.json", "governance.json", "hooks/policy-hook-entry.mjs", ".gitignore",
  "rules/AGENTS.md", "docs/INSTALL_GUIDE.md", "docs/TROUBLESHOOTING.md", "docs/ROLLBACK_GUIDE.md",
  "assets/logo.svg", "spec.toml",
];
const HOOK_EVENTS = ["PreToolUse", "PostToolUse", "Stop", "SessionStart", "PreInvocation", "PostInvocation"];
const SECRET_RES = [
  /(?:["']?)\bNID_AUT\b(?:["']?)\s*[:=]\s*["']?[A-Za-z0-9+/=_%-]{12,}/,
  /(?:["']?)\bNID_SES\b(?:["']?)\s*[:=]\s*["']?[A-Za-z0-9+/=_%-]{12,}/,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  /\bsk-(?:ant-)?[A-Za-z0-9_-]{24,}\b/,
  /\bAIza[0-9A-Za-z_-]{35}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /hooks\.slack\.com\/services\/[A-Za-z0-9/_-]{12,}/i,
  /discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]{20,}/i,
  /api\.telegram\.org\/bot\d{7,12}:[A-Za-z0-9_-]{20,}/i,
  /"refresh_token"\s*:\s*"[^"]{16,}"/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];
const WEBHOOK_HOST_RE = /^[a-z0-9.-]+$/;
const SCAN_EXT_RE = /\.(md|json|mjs|js|ts|yml|yaml|toml|sh|ps1|svg|txt)$/i;
const MAX_SCAN_DEPTH = 32;
export const stripBom = (s) => s.replace(/^\uFEFF/, "");

export function safeLstat(absPath) {
  try {
    return lstatSync(absPath);
  } catch {
    return null;
  }
}

export function readJsonStrict(absPath, label, errors) {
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

function hasRealHookHandler(hooks) {
  const containers = [hooks, hooks.hooks].filter((v) => v && typeof v === "object" && !Array.isArray(v));
  return containers.some((obj) =>
    HOOK_EVENTS.some((ev) => Array.isArray(obj[ev]) && obj[ev].length > 0 && JSON.stringify(obj[ev]).includes("policy-hook-entry")),
  );
}

function validateGovernanceConfig(gov, errors) {
  if (gov.schemaVersion !== 1) errors.push("$P/governance.json must declare schemaVersion: 1");
  if (!Array.isArray(gov.permanentDenials) || new Set(gov.permanentDenials).size < 6) {
    errors.push("$P/governance.json requires permanentDenials with >=6 unique entries");
  }
  if (!gov.hostHookMatrix || typeof gov.hostHookMatrix !== "object") {
    errors.push("$P/governance.json requires hostHookMatrix");
  }
  if (!gov.executionLimits || typeof gov.executionLimits !== "object") {
    errors.push("$P/governance.json requires executionLimits");
  }
  if (gov.notifyConfigRef !== ".runtime/notify-secrets.json") {
    errors.push('$P/governance.json notifyConfigRef must be ".runtime/notify-secrets.json"');
  }
  const hosts = gov.egressPolicy?.allowedWebhookHosts;
  if (!Array.isArray(hosts) || hosts.some((h) => typeof h !== "string" || !WEBHOOK_HOST_RE.test(h))) {
    errors.push("$P/governance.json egressPolicy.allowedWebhookHosts must contain bare hostnames only (no URLs/tokens)");
  }
}

export function checkManifestsAndConfigs(pRoot, errors) {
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
    let logoRealOk = false;
    if (!logoUnsafe && safeLstat(logoAbs)?.isFile()) {
      try {
        const realRel = relative(realpathSync(pRoot), realpathSync(logoAbs)).replace(/\\/g, "/");
        logoRealOk = Boolean(realRel) && !realRel.startsWith("..") && !isAbsolute(realRel) && !/^[A-Za-z]:/.test(realRel);
      } catch {}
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
  for (const rel of [".claude-plugin/plugin.json", ".codex-plugin/plugin.json"]) {
    const manifest = readJsonStrict(join(pRoot, rel), `$P/${rel}`, errors);
    if (manifest && manifest.name !== "datalab-blog-autopilot") errors.push(`$P/${rel} name must be "datalab-blog-autopilot"`);
  }
  const mp = readJsonStrict(join(pRoot, ".claude-plugin/marketplace.json"), "$P/.claude-plugin/marketplace.json", errors);
  if (mp && (!Array.isArray(mp.plugins) || !mp.plugins.some((e) => e?.name === "datalab-blog-autopilot"))) {
    errors.push('$P/.claude-plugin/marketplace.json must list plugin "datalab-blog-autopilot"');
  }
  const mcp = readJsonStrict(join(pRoot, "mcp_config.json"), "$P/mcp_config.json", errors);
  if (mcp && (!mcp.mcpServers || typeof mcp.mcpServers !== "object" || Array.isArray(mcp.mcpServers) || Object.keys(mcp.mcpServers).length === 0)) {
    errors.push("$P/mcp_config.json must declare non-empty mcpServers object");
  }
  const hooks = readJsonStrict(join(pRoot, "hooks.json"), "$P/hooks.json", errors);
  if (hooks && !hasRealHookHandler(hooks)) {
    errors.push("$P/hooks.json must declare at least one active lifecycle hook invoking policy-hook-entry.mjs");
  }
  const gov = readJsonStrict(join(pRoot, "governance.json"), "$P/governance.json", errors);
  if (gov) validateGovernanceConfig(gov, errors);
}

export function hasCompiledJs(dir, depth = 0) {
  if (!safeLstat(dir)?.isDirectory() || depth > 8) return false;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isFile() && /\.(?:m?js)$/.test(entry.name)) return true;
    if (entry.isDirectory() && hasCompiledJs(abs, depth + 1)) return true;
  }
  return false;
}

export function scanPluginSecrets(dir, errors, depth = 0) {
  if (!safeLstat(dir)?.isDirectory()) return;
  if (depth > MAX_SCAN_DEPTH) {
    errors.push(`Directory nesting exceeds max depth (${MAX_SCAN_DEPTH}) during secret scan: ${dir}`);
    return;
  }
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git"].includes(entry.name)) continue;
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
