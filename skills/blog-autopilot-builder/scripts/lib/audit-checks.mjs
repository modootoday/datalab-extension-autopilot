import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkManifestsAndConfigs, safeLstat } from "./audit-config-checks.mjs";

export { checkManifestsAndConfigs, safeLstat };

export const REQUIRED_WORKSPACE_DIRS = [
  "drafts", "board", "profiles", "reports", "docs", "backups", ".runtime",
];
export const FORBIDDEN_PERSONAL_ENTRIES = [
  "drafts", "board", "profiles", "reports", "backups", ".runtime", ".datalab-workspace.local.json", ".env",
];
export const REQUIRED_PLUGIN_DIRS = ["src", "dist", "tests"];
export const REQUIRED_PLUGIN_FILES = [
  "plugin.json", ".claude-plugin/plugin.json", ".claude-plugin/marketplace.json", ".codex-plugin/plugin.json",
  "gemini-extension.json", "GEMINI.md", "package.json", "tsconfig.json",
  "mcp_config.json", "hooks.json", "governance.json", "hooks/policy-hook-entry.mjs", ".gitignore",
  "rules/AGENTS.md", "docs/INSTALL_GUIDE.md", "docs/TROUBLESHOOTING.md", "docs/ROLLBACK_GUIDE.md",
  "assets/logo.svg", "spec.toml",
];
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
const SCAN_EXT_RE = /\.(md|json|mjs|cjs|mts|js|ts|yml|yaml|toml|sh|ps1|svg|txt|html|htm)$/i;
const MAX_SCAN_DEPTH = 32;
const MAX_SCAN_BYTES = 1048576;
export const stripBom = (s) => s.replace(/^\uFEFF/, "");

export function hasCompiledJs(dir, depth = 0) {
  if (!safeLstat(dir)?.isDirectory() || depth > 8) return false;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isFile() && /\.(?:m?js)$/.test(entry.name)) return true;
    if (entry.isDirectory() && hasCompiledJs(abs, depth + 1)) return true;
  }
  return false;
}

export function checkCompiledDistEntries(pRoot, errors) {
  const distDir = join(pRoot, "dist");
  if (!safeLstat(distDir)?.isDirectory()) return;
  if (!hasCompiledJs(distDir)) {
    errors.push("$P/dist/ must contain compiled JavaScript output (run npm run build first)");
    return;
  }
  const hasEntry = (parts) =>
    [".js", ".mjs"].some((ext) => safeLstat(join(distDir, ...parts.slice(0, -1), `${parts.at(-1)}${ext}`))?.isFile());
  if (!hasEntry(["hooks", "policy-hooks"])) {
    errors.push("$P/dist/hooks/policy-hooks.{js,mjs} compiled hook entry is missing");
  }
  if (!hasEntry(["mcp", "blog-runtime-server"])) {
    errors.push("$P/dist/mcp/blog-runtime-server.{js,mjs} compiled MCP server entry is missing");
  }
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
    if (entry.isDirectory()) {
      scanPluginSecrets(abs, errors, depth + 1);
      continue;
    }
    const shouldScan = SCAN_EXT_RE.test(entry.name) || entry.name.startsWith(".env") || !entry.name.includes(".");
    if (!entry.isFile() || !shouldScan) continue;
    const st = safeLstat(abs);
    if (!st || st.size > MAX_SCAN_BYTES) continue;
    const raw = readFileSync(abs);
    if (raw.includes(0x00)) continue;
    const txt = raw.toString("utf8");
    for (const re of SECRET_RES) {
      if (re.test(txt)) errors.push(`Secret pattern detected in ${abs}`);
    }
  }
}
