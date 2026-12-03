#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { atomicWriteJson } from "./lib/probe-helpers.mjs";
import { writeWorkspacePointer } from "./state-machine.mjs";

const SIBLING_DIRS = ["drafts", "board", "profiles", "reports", "docs", "backups", ".runtime"];
const VALID_RUNNERS = new Set(["claude-cli", "codex-cli", "gemini-cli", "agy-automation", "desktop-manual-only"]);
const VALID_TIER_B = new Set(["mcp_proxy_only", "read_prep_manual_confirm"]);
const USER_EXTENDABLE_CORE = new Set(["src/hooks/policy-hooks.ts", "src/mcp/blog-runtime-server.ts"]);

function shouldPreserveOnUpgrade(rel, preservePatterns) {
  if (USER_EXTENDABLE_CORE.has(rel)) return true;
  for (const pat of preservePatterns ?? []) {
    if (pat.endsWith("/*")) {
      if (rel.startsWith(pat.slice(0, -1))) return true;
    } else if (rel === pat) {
      return true;
    }
  }
  return false;
}

function mergePackageJson(src, dst) {
  const tpl = JSON.parse(readFileSync(src, "utf8").replace(/^\uFEFF/, ""));
  const cur = JSON.parse(readFileSync(dst, "utf8").replace(/^\uFEFF/, ""));
  const out = { ...cur, ...tpl };
  out.scripts = { ...(tpl.scripts ?? {}), ...(cur.scripts ?? {}) };
  if (tpl.dependencies || cur.dependencies) {
    out.dependencies = { ...(tpl.dependencies ?? {}), ...(cur.dependencies ?? {}) };
  }
  out.devDependencies = { ...(tpl.devDependencies ?? {}), ...(cur.devDependencies ?? {}) };
  return `${JSON.stringify(out, null, 2)}\n`;
}

function mergeGovernanceJson(src, dst, upgradeSafe, explicitTierB, tierBMode) {
  const tpl = JSON.parse(readFileSync(src, "utf8").replace(/^\uFEFF/, ""));
  if (!upgradeSafe || !existsSync(dst)) {
    tpl.hostHookMatrix.tierB.enforcementMode = tierBMode;
    return tpl;
  }
  const cur = JSON.parse(readFileSync(dst, "utf8").replace(/^\uFEFF/, ""));
  tpl.permanentDenials = Array.from(new Set([...(tpl.permanentDenials ?? []), ...(cur.permanentDenials ?? [])]));
  tpl.hostHookMatrix.tierB.enforcementMode = explicitTierB ?? cur?.hostHookMatrix?.tierB?.enforcementMode ?? tierBMode;
  if (Array.isArray(cur?.egressPolicy?.allowedWebhookHosts)) {
    tpl.egressPolicy.allowedWebhookHosts = cur.egressPolicy.allowedWebhookHosts;
  }
  tpl.egressPolicy.denyInlineNetworkScripts = true;
  if (cur?.executionLimits && typeof cur.executionLimits === "object") {
    tpl.executionLimits = { ...(tpl.executionLimits ?? {}), ...cur.executionLimits };
  }
  return tpl;
}

export function resolveTemplateRoot(explicitRoot) {
  if (explicitRoot !== undefined) {
    const trimmed = typeof explicitRoot === "string" ? explicitRoot.trim() : "";
    const explicit = trimmed ? resolve(trimmed) : "";
    if (!explicit || !existsSync(join(explicit, "template-manifest.json"))) {
      throw new Error(`Starter template bundle missing at --template-root "${explicitRoot}".`);
    }
    return explicit;
  }
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    resolve(scriptDir, "..", "..", "..", "templates", "datalab-blog-autopilot"),
    resolve(scriptDir, "..", "..", "..", "plugins", "datalab-extension-autopilot", "templates", "datalab-blog-autopilot"),
  ];
  for (const cand of candidates) {
    if (existsSync(join(cand, "template-manifest.json"))) return cand;
  }
  throw new Error(
    `Starter template bundle missing (checked ${candidates.join(", ")}). Pass --template-root <path-to-templates/datalab-blog-autopilot> or run from the full datalab-extension-autopilot plugin bundle.`,
  );
}

export function buildInitialHeadlessRunner(runnerType = "desktop-manual-only") {
  if (!VALID_RUNNERS.has(runnerType)) throw new Error(`Unsupported runnerType "${runnerType}"`);
  const specMap = {
    "claude-cli": { command: "claude", args: ["-p", "--permission-mode", "acceptEdits", "--output-format", "json"], flag: "--mcp-config", auth: "cli_subscription_session", meter: "subscription_run_quota" },
    "codex-cli": { command: "codex", args: ["-a", "never", "exec", "--skip-git-repo-check", "--ephemeral", "-s", "workspace-write", "-"], flag: null, auth: "cli_subscription_session", meter: "subscription_run_quota" },
    "gemini-cli": { command: "gemini", args: ["-p", "", "--approval-mode", "auto_edit"], flag: null, auth: "cli_subscription_session", meter: "subscription_run_quota" },
    "agy-automation": { command: "agy", args: ["run"], flag: null, auth: "agy_sidecar", meter: "subscription_run_quota" },
    "desktop-manual-only": { command: null, args: [], flag: null, auth: "interactive_desktop_only", meter: "subscription_run_quota" },
  };
  const cfg = specMap[runnerType];
  return {
    schemaVersion: 1,
    runnerType,
    command: cfg.command,
    nonInteractiveArgs: cfg.args,
    mcpConfigFlag: cfg.flag,
    authMode: cfg.auth,
    meteringMode: cfg.meter,
    maxTurns: 24,
    timeoutSec: 900,
    maxRetries: 2,
    backoffSec: 60,
    browserRecovery: {
      autoLaunchProfile: false,
      browserBinary: null,
      userDataDir: null,
      profileDirectory: null,
      sidePanelRequired: true,
      waitReadySec: 30,
    },
    strictPauseSync: true,
    ...(runnerType === "desktop-manual-only" ? { desktopOnlyFallback: "LOGIN_CATCHUP_INTERACTIVE" } : {}),
  };
}

/**
 * Scaffold or upgrade-safe refresh a standalone datalab-blog-autopilot workspace from templates/.
 * Never overwrites user profiles, boards, drafts, custom-* rules, or .runtime/notify-secrets.json.
 * @param {{ workspaceRoot: string, runnerType?: string, tierBMode?: string, homeDir?: string, upgradeSafe?: boolean, templateRoot?: string }} opts
 */
export function scaffoldWorkspace(opts) {
  if (!opts || typeof opts.workspaceRoot !== "string" || !opts.workspaceRoot.trim()) {
    throw new Error("Flag --workspace requires a non-empty path");
  }
  const runnerType = opts.runnerType ?? "desktop-manual-only";
  const explicitTierB = opts.tierBMode;
  const tierBMode = explicitTierB ?? "mcp_proxy_only";
  if (!VALID_TIER_B.has(tierBMode)) throw new Error(`Invalid --tier-b mode "${tierBMode}"`);

  const wRoot = resolve(opts.workspaceRoot);
  const pRoot = join(wRoot, "plugins", "datalab-blog-autopilot");
  const homeDir = opts.homeDir ?? homedir();
  const upgradeSafe = Boolean(opts.upgradeSafe);
  const templateRoot = resolveTemplateRoot(opts.templateRoot);
  const manifest = JSON.parse(readFileSync(join(templateRoot, "template-manifest.json"), "utf8").replace(/^\uFEFF/, ""));

  for (const dir of SIBLING_DIRS) mkdirSync(join(wRoot, dir), { recursive: true });
  mkdirSync(pRoot, { recursive: true });

  let copiedFiles = 0;
  let skippedFiles = 0;
  let effectiveTierBMode = tierBMode;
  for (const rel of manifest.files ?? []) {
    const src = join(templateRoot, rel);
    const dst = join(pRoot, rel);
    if (upgradeSafe && existsSync(dst) && shouldPreserveOnUpgrade(rel, manifest.preserveOnUpgrade)) {
      skippedFiles += 1;
      continue;
    }
    mkdirSync(dirname(dst), { recursive: true });
    if (rel === "governance.json") {
      const gov = mergeGovernanceJson(src, dst, upgradeSafe, explicitTierB, tierBMode);
      effectiveTierBMode = gov.hostHookMatrix.tierB.enforcementMode;
      writeFileSync(dst, `${JSON.stringify(gov, null, 2)}\n`, "utf8");
    } else if (rel === "package.json" && upgradeSafe && existsSync(dst)) {
      writeFileSync(dst, mergePackageJson(src, dst), "utf8");
    } else {
      copyFileSync(src, dst);
    }
    copiedFiles += 1;
  }

  const now = new Date().toISOString();
  atomicWriteJson(join(wRoot, ".datalab-workspace.local.json"), { schemaVersion: 1, workspaceRoot: wRoot, pluginRoot: pRoot, updatedAt: now });
  const runnerPath = join(wRoot, ".runtime", "headless-runner.json");
  if (!upgradeSafe || !existsSync(runnerPath)) atomicWriteJson(runnerPath, buildInitialHeadlessRunner(runnerType));
  const pausePath = join(wRoot, ".runtime", "PAUSE_ALL.json");
  if (!upgradeSafe || !existsSync(pausePath)) {
    atomicWriteJson(pausePath, { schemaVersion: 1, paused: true, source: "cli", syncedFromBoardAt: null, updatedAt: now });
  }
  writeWorkspacePointer(wRoot, homeDir);

  return { ok: true, workspaceRoot: wRoot, pluginRoot: pRoot, templateVersion: manifest.version, copiedFiles, skippedFiles, runnerType, tierBMode: effectiveTierBMode };
}

function parseArgs(args) {
  const out = {};
  for (let i = 0; i < args.length; i += 1) {
    const tok = args[i];
    if (tok === "--upgrade-safe") {
      out.upgradeSafe = true;
      continue;
    }
    if (!tok.startsWith("--")) throw new Error(`Unexpected argument "${tok}"`);
    const eq = tok.indexOf("=");
    const flag = eq === -1 ? tok : tok.slice(0, eq);
    const val = eq === -1 ? args[++i] : tok.slice(eq + 1);
    if (!val || val.startsWith("--")) throw new Error(`Flag ${flag} requires a value`);
    if (flag === "--workspace") out.workspaceRoot = val;
    else if (flag === "--runner") out.runnerType = val;
    else if (flag === "--tier-b") out.tierBMode = val;
    else if (flag === "--home") out.homeDir = val;
    else if (flag === "--template-root") out.templateRoot = val;
    else throw new Error(`Unknown flag "${flag}"`);
  }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  try {
    const res = scaffoldWorkspace(parseArgs(process.argv.slice(2)));
    console.log(JSON.stringify(res, null, 2));
  } catch (err) {
    console.error(`scaffold-workspace: FAIL: ${err.message}`);
    process.exit(1);
  }
}
