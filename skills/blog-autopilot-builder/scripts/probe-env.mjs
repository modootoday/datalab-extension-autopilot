#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { homedir, platform } from "node:os";
import { posix, resolve, win32 } from "node:path";
import { fileURLToPath } from "node:url";

const joinFor = (osName) => (osName === "win32" ? win32.join : posix.join);

export const KR_ROOT_NAME = "\uB370\uC774\uD130\uB7A9\uD234\uC988";
const CLOUD_MARKERS = ["onedrive", "icloud", "mobile documents", "dropbox", "google drive", "googledrive"];

/**
 * Detect whether a filesystem path resides inside a cloud-synced directory.
 * @param {string} targetPath
 * @returns {{ synced: boolean, provider: string | null }}
 */
export function detectCloudSync(targetPath) {
  const lower = String(targetPath ?? "").replace(/\\/g, "/").toLowerCase();
  for (const marker of CLOUD_MARKERS) {
    if (lower.includes(marker)) return { synced: true, provider: marker };
  }
  return { synced: false, provider: null };
}

function queryWinDocumentsDir(run, home, env) {
  const ps = run("powershell", [
    "-NoProfile",
    "-Command",
    "[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); [Environment]::GetFolderPath('MyDocuments')",
  ]);
  const psOut = (ps?.out ?? "").replace(/^\uFEFF/, "").trim();
  if (ps?.ok && psOut) return psOut.split(/\r?\n/)[0].trim();

  const regCmd =
    '/d /c "chcp 65001 >nul && reg query "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders" /v Personal"';
  const res = run("cmd.exe", [regCmd], { verbatim: true });
  if (!res?.ok) return null;
  const m = res.out.replace(/^\uFEFF/, "").match(/Personal\s+REG_(?:EXPAND_)?SZ\s+(.+)/i);
  if (!m) return null;
  return m[1].trim().replace(/%([^%]+)%/g, (all, key) => {
    if (key.toUpperCase() === "USERPROFILE") return home;
    const hit = Object.entries(env).find(([k]) => k.toUpperCase() === key.toUpperCase());
    return hit?.[1] ?? all;
  });
}

/**
 * Compute recommended single unified workspace root avoiding cloud sync paths.
 * @param {{ platform?: string, home?: string, env?: Record<string, string | undefined>, hasDDrive?: boolean, exists?: (p: string) => boolean, winDocuments?: string | null, run?: typeof defaultRun }} [ctx]
 */
export function resolveRecommendedWorkspace(ctx = {}) {
  const osName = ctx.platform ?? platform();
  const home = ctx.home ?? homedir();
  const env = ctx.env ?? process.env;
  const check = ctx.exists ?? existsSync;
  const run = ctx.run ?? defaultRun;

  const join = joinFor(osName);
  let docsBase = join(home, "Documents");
  if (osName === "win32") {
    const regDocs = ctx.winDocuments !== undefined ? ctx.winDocuments : queryWinDocumentsDir(run, home, env);
    const oneDriveRoot = env.OneDrive || env.OneDriveCommercial || env.OneDriveConsumer;
    docsBase = regDocs || (oneDriveRoot ? join(oneDriveRoot, "Documents") : docsBase);
  }
  const documentsCandidate = join(docsBase, KR_ROOT_NAME);
  let cloud = detectCloudSync(documentsCandidate);

  if (!cloud.synced && osName === "darwin") {
    const iCloudDocs = join(home, "Library", "Mobile Documents", "com~apple~CloudDocs", "Documents");
    if (check(iCloudDocs)) cloud = { synced: true, provider: "icloud-documents" };
  }

  if (!cloud.synced) {
    return { documentsCandidate, cloudAvoided: false, cloudProvider: null, workspaceRoot: documentsCandidate, shortcutNeeded: false };
  }

  const workspaceRoot =
    osName === "win32"
      ? (ctx.hasDDrive ?? check("D:\\")) ? join("D:\\", KR_ROOT_NAME) : join(home, KR_ROOT_NAME)
      : join(home, KR_ROOT_NAME);

  return { documentsCandidate, cloudAvoided: true, cloudProvider: cloud.provider, workspaceRoot, shortcutNeeded: true };
}

/**
 * Resolve ImageMagick binary while blocking Windows System32\convert.exe.
 * @param {(cmd: string, args: string[]) => { ok: boolean, out: string }} run
 * @param {string} [osName]
 */
export function probeImageMagick(run, osName = platform()) {
  if (typeof run !== "function") return { available: false, bin: null, blockedWindowsConvert: false };
  const magick = run("magick", ["-version"]);
  if (magick?.ok && /ImageMagick/i.test(magick.out)) return { available: true, bin: "magick", blockedWindowsConvert: false };
  const conv = run("convert", ["-version"]);
  if (conv?.ok && /ImageMagick/i.test(conv.out)) return { available: true, bin: "convert", blockedWindowsConvert: false };
  return { available: false, bin: null, blockedWindowsConvert: osName === "win32" };
}

/**
 * Check OS CJK font availability for P0 local media rendering.
 * @param {{ platform?: string, exists?: (p: string) => boolean, run?: typeof defaultRun }} [ctx]
 * @returns {boolean}
 */
export function probeCjkFont(ctx = {}) {
  const osName = ctx.platform ?? platform();
  const check = ctx.exists ?? existsSync;
  const run = ctx.run ?? defaultRun;
  if (osName === "win32") return check("C:\\Windows\\Fonts\\malgun.ttf") || check("C:\\Windows\\Fonts\\malgunbd.ttf");
  if (osName === "darwin") return check("/System/Library/Fonts/AppleSDGothicNeo.ttc");
  const fc = run("fc-list", [":lang=ko"]);
  return Boolean(fc?.ok && fc.out.trim().length > 0);
}

function findOnPath(cmd, env, osName, check) {
  const dirs = String(env.PATH ?? env.Path ?? "").split(osName === "win32" ? ";" : ":").filter(Boolean);
  const exts = osName === "win32" ? [".exe", ".cmd", ".bat", ""] : [""];
  return dirs.some((dir) => exts.some((ext) => check(joinFor(osName)(dir, `${cmd}${ext}`))));
}

function defaultRun(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { encoding: "utf8", timeout: 5000, windowsHide: true, windowsVerbatimArguments: Boolean(opts.verbatim) });
  return { ok: res.status === 0, out: `${res.stdout ?? ""}\n${res.stderr ?? ""}`.trim(), blocked: Boolean(res.error && res.error.code !== "ENOENT") };
}

function safeListDir(dir) {
  try { return readdirSync(dir); } catch { return []; }
}

/**
 * Detect installed AI client configs/directories without mutating anything.
 * @param {{ home?: string, platform?: string, env?: Record<string, string | undefined>, exists?: (p: string) => boolean, listDir?: (p: string) => string[] }} [ctx]
 */
export function detectAiClients(ctx = {}) {
  const home = ctx.home ?? homedir();
  const osName = ctx.platform ?? platform();
  const env = ctx.env ?? process.env;
  const check = ctx.exists ?? existsSync;
  const listDir = ctx.listDir ?? safeListDir;
  const join = joinFor(osName);
  const appData = env.APPDATA ?? join(home, "AppData", "Roaming");
  const localAppData = env.LOCALAPPDATA ?? join(home, "AppData", "Local");

  let chatgptDesktop = false;
  if (osName === "win32") {
    chatgptDesktop = listDir(join(localAppData, "Packages")).some((name) => /^OpenAI\.(?:ChatGPT(?:-Desktop)?|Codex)_/i.test(name));
  } else if (osName === "darwin") {
    chatgptDesktop = check("/Applications/ChatGPT.app");
  }

  return {
    claudeCode: check(join(home, ".claude")) || check(join(home, ".claude.json")),
    claudeDesktop:
      osName === "win32"
        ? check(join(appData, "Claude"))
        : osName === "darwin"
          ? check(join(home, "Library", "Application Support", "Claude"))
          : check(join(home, ".config", "Claude")),
    chatgptDesktop,
    codexCli: check(join(home, ".codex")),
    antigravity: check(join(home, ".gemini", "config")) || check(join(home, ".gemini", "antigravity")),
    cursor: check(join(home, ".cursor")),
    windsurf: check(join(home, ".codeium", "windsurf")),
    geminiCli: check(join(home, ".gemini", "settings.json")) || check(join(home, ".gemini", "extensions")),
  };
}

function parseNodeMajorMinor(ver) {
  const m = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:[-+].*)?$/i.exec(String(ver ?? "").trim());
  return m ? { major: Number(m[1]), minor: Number(m[2] ?? 0) } : null;
}

/**
 * True when Node semver string meets target runtime minimum (>=20.11.0).
 * @param {string} ver
 */
export function meetsMinNodeVersion(ver) {
  const parsed = parseNodeMajorMinor(ver);
  return Boolean(parsed && (parsed.major > 20 || (parsed.major === 20 && parsed.minor >= 11)));
}

/**
 * True when Node semver string meets builder repo minimum (>=22.0.0).
 * @param {string} ver
 */
export function meetsBuilderNodeVersion(ver) {
  const parsed = parseNodeMajorMinor(ver);
  return Boolean(parsed && parsed.major >= 22);
}

/**
 * Execute full read-only Phase 0 environment probe.
 * @param {{ run?: typeof defaultRun, platform?: string, home?: string, env?: Record<string, string | undefined>, exists?: (p: string) => boolean, listDir?: (p: string) => string[], hasDDrive?: boolean, winDocuments?: string | null, nodeVersion?: string }} [ctx]
 */
export function runProbe(ctx = {}) {
  const run = ctx.run ?? defaultRun;
  const osName = ctx.platform ?? platform();
  const home = ctx.home ?? homedir();
  const env = ctx.env ?? process.env;
  const check = ctx.exists ?? existsSync;
  const nodeVer = ctx.nodeVersion ?? process.version;
  const probeBin = (bin, args) => {
    const res = run(bin, args);
    if (res.ok) return { ok: true, out: res.out };
    return res.blocked && findOnPath(bin, env, osName, check) ? { ok: true, out: "detected-on-PATH (sandboxed)" } : res;
  };
  const git = probeBin("git", ["--version"]);
  const ffmpeg = probeBin("ffmpeg", ["-version"]);
  const ffprobe = probeBin("ffprobe", ["-version"]);
  let im = probeImageMagick(run, osName);
  if (!im.available && (git.out.includes("sandboxed") || run("magick", ["-version"]).blocked) && findOnPath("magick", env, osName, check)) {
    im = { available: true, bin: "magick", blockedWindowsConvert: false };
  }
  const cjkFont = probeCjkFont({ platform: osName, exists: check, run });
  const workspace = resolveRecommendedWorkspace(ctx);
  const aiClients = detectAiClients(ctx);
  const pluginDir = joinFor(osName)(home, ".gemini", "config", "plugins", "datalab-blog-autopilot");

  return {
    schema: "blog-autopilot-probe-v1",
    readOnly: true,
    os: osName,
    node: { version: nodeVer, meetsMinimum: meetsMinNodeVersion(nodeVer), meetsBuilderMinimum: meetsBuilderNodeVersion(nodeVer) },
    git: { available: git.ok, version: git.out.split("\n")[0] || null },
    media: { ffmpeg: ffmpeg.ok, ffprobe: ffprobe.ok, imageMagick: im, cjkFont, p0Ready: ffmpeg.ok && ffprobe.ok && im.available && cjkFont },
    workspace,
    aiClients,
    collisions: { antigravityTargetPluginExists: check(pluginDir) },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  console.log(JSON.stringify(runProbe(), null, 2));
}
