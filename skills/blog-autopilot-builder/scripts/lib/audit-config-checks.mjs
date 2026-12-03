import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";

export const ALLOWED_PLUGIN_FIELDS = new Set([
  "$schema", "name", "displayName", "version", "description", "logo",
  "suggestedPrompts", "author", "homepage", "repository", "license", "keywords",
]);
const CORE_DENIALS = [
  "naver_publish", "naver_scheduled_publish", "naver_post_delete",
  "naver_social_auto_submit", "naver_cookie_storage", "unverified_self_purchase_claim",
];
const WEBHOOK_HOST_RE = /^[a-z0-9.-]+$/;
const stripBom = (s) => s.replace(/^\uFEFF/, "");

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

function hasRealHooks(hooks) {
  const containers = [hooks, hooks.hooks].filter((v) => v && typeof v === "object" && !Array.isArray(v));
  return containers.some((obj) =>
    ["PreToolUse", "Stop"].every(
      (ev) => Array.isArray(obj[ev]) && obj[ev].length > 0 && JSON.stringify(obj[ev]).includes("policy-hook-entry"),
    ),
  );
}

function validateLimits(limits, errors) {
  if (!limits || typeof limits !== "object" || Array.isArray(limits)) {
    errors.push("$P/governance.json requires executionLimits");
    return;
  }
  const ranges = [
    ["maxRetries", 1, 3],
    ["pollTimeoutSec", 30, 300],
    ["runTimeoutSec", 120, 1800],
    ["maxTurns", 5, 40],
  ];
  for (const [key, min, max] of ranges) {
    const val = limits[key];
    if (!Number.isInteger(val) || val < min || val > max) {
      errors.push(`$P/governance.json executionLimits.${key} must be an integer in ${min}..${max}`);
    }
  }
}

function validateGovernanceConfig(gov, errors) {
  if (gov.schemaVersion !== 1) errors.push("$P/governance.json must declare schemaVersion: 1");
  const denials = Array.isArray(gov.permanentDenials) ? new Set(gov.permanentDenials) : new Set();
  if (denials.size < 6 || CORE_DENIALS.some((d) => !denials.has(d))) {
    errors.push("$P/governance.json permanentDenials must include all 6 core safety denials");
  }
  const hm = gov.hostHookMatrix;
  if (
    !hm || typeof hm !== "object" || !Array.isArray(hm.tierA) ||
    !hm.tierB || typeof hm.tierB !== "object" || !Array.isArray(hm.tierB.hosts) ||
    !["mcp_proxy_only", "read_prep_manual_confirm"].includes(hm.tierB.enforcementMode)
  ) {
    errors.push("$P/governance.json requires valid hostHookMatrix (tierA array + tierB hosts/enforcementMode)");
  }
  validateLimits(gov.executionLimits, errors);
  if (gov.notifyConfigRef !== ".runtime/notify-secrets.json") {
    errors.push('$P/governance.json notifyConfigRef must be ".runtime/notify-secrets.json"');
  }
  if (gov.egressPolicy?.denyInlineNetworkScripts !== true) {
    errors.push("$P/governance.json egressPolicy.denyInlineNetworkScripts must be true");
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
  const ge = readJsonStrict(join(pRoot, "gemini-extension.json"), "$P/gemini-extension.json", errors);
  if (ge && (ge.name !== "datalab-blog-autopilot" || ge.contextFileName !== "GEMINI.md")) {
    errors.push('$P/gemini-extension.json must declare name="datalab-blog-autopilot" and contextFileName="GEMINI.md"');
  }
  const mcp = readJsonStrict(join(pRoot, "mcp_config.json"), "$P/mcp_config.json", errors);
  if (mcp && (!mcp.mcpServers || typeof mcp.mcpServers !== "object" || Array.isArray(mcp.mcpServers) || Object.keys(mcp.mcpServers).length === 0)) {
    errors.push("$P/mcp_config.json must declare non-empty mcpServers object");
  }
  const hooks = readJsonStrict(join(pRoot, "hooks.json"), "$P/hooks.json", errors);
  if (hooks && !hasRealHooks(hooks)) {
    errors.push("$P/hooks.json must declare active PreToolUse and Stop handlers invoking policy-hook-entry.mjs");
  }
  const gov = readJsonStrict(join(pRoot, "governance.json"), "$P/governance.json", errors);
  if (gov) validateGovernanceConfig(gov, errors);
}
