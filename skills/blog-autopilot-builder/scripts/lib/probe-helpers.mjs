import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { accessSync, constants, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, posix, win32 } from "node:path";

export const WORKSPACE_POINTER_FILE = ".datalab-autopilot-workspace.json";
const RETRY_CODES = new Set(["EPERM", "EBUSY", "EACCES"]);

export const joinFor = (osName) => (osName === "win32" ? win32.join : posix.join);

/**
 * Atomically write JSON with Windows antivirus EPERM/EBUSY rename retry fallback.
 * @param {string} file
 * @param {unknown} payload
 */
export function atomicWriteJson(file, payload) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${randomUUID()}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      renameSync(tmp, file);
      return;
    } catch (err) {
      if (!RETRY_CODES.has(err?.code) || attempt === 4) {
        if (RETRY_CODES.has(err?.code)) {
          try {
            copyFileSync(tmp, file);
            unlinkSync(tmp);
            return;
          } catch {}
        }
        try {
          unlinkSync(tmp);
        } catch {}
        throw err;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25 * (attempt + 1));
    }
  }
}

export function safeListDir(dir) {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
}

export function defaultIsWritable(targetPath) {
  try {
    accessSync(targetPath, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

export function defaultRun(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    encoding: "utf8",
    timeout: 5000,
    windowsHide: true,
    windowsVerbatimArguments: Boolean(opts.verbatim),
  });
  return {
    ok: res.status === 0,
    out: `${res.stdout ?? ""}\n${res.stderr ?? ""}`.trim(),
    blocked: Boolean(res.error && res.error.code !== "ENOENT"),
  };
}

export function findOnPath(cmd, env, osName, check = existsSync) {
  const dirs = String(env.PATH ?? env.Path ?? "")
    .split(osName === "win32" ? ";" : ":")
    .filter(Boolean);
  const exts = osName === "win32" ? [".exe", ".cmd", ".bat", ""] : [""];
  const join = joinFor(osName);
  return dirs.some((dir) => exts.some((ext) => check(join(dir, `${cmd}${ext}`))));
}

/**
 * Read optional home-dir workspace pointer written by Phase 1 for custom $W resume.
 * @param {string} home
 * @param {string} osName
 * @param {{ exists?: (p: string) => boolean, readText?: (p: string) => string }} [io]
 */
export function readSavedWorkspacePointer(home, osName, io = {}) {
  const check = io.exists ?? existsSync;
  const read = io.readText ?? ((p) => readFileSync(p, "utf8"));
  const pointerPath = joinFor(osName)(home, WORKSPACE_POINTER_FILE);
  if (!check(pointerPath)) return null;
  try {
    const parsed = JSON.parse(read(pointerPath).replace(/^\uFEFF/, ""));
    if (parsed && typeof parsed.workspaceRoot === "string" && parsed.workspaceRoot.trim()) {
      return { workspaceRoot: parsed.workspaceRoot.trim(), updatedAt: parsed.updatedAt ?? null };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Probe Chromium browser binary for headless infographic rendering & profile recovery.
 * @param {string} osName
 * @param {Record<string, string | undefined>} env
 * @param {(p: string) => boolean} check
 */
export function probeBrowserBinary(osName, env, check) {
  const localAppData = env.LOCALAPPDATA ?? "";
  const candidates =
    osName === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          ...(localAppData ? [win32.join(localAppData, "Google\\Chrome\\Application\\chrome.exe")] : []),
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
          ...(localAppData ? [win32.join(localAppData, "Microsoft\\Edge\\Application\\msedge.exe")] : []),
          "C:\\Program Files\\Naver\\Naver Whale\\Application\\whale.exe",
          ...(localAppData ? [win32.join(localAppData, "Naver\\Naver Whale\\Application\\whale.exe")] : []),
        ]
      : osName === "darwin"
        ? [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
            "/Applications/Whale.app/Contents/MacOS/Whale",
          ]
        : [];
  for (const p of candidates) {
    if (check(p)) return p;
  }
  for (const bin of ["google-chrome", "chromium", "chromium-browser", "microsoft-edge", "msedge", "chrome"]) {
    if (findOnPath(bin, env, osName, check)) return bin;
  }
  return null;
}

/**
 * Probe available headless CLI runners for scheduled unattended execution.
 * @param {{ env: Record<string, string | undefined>, osName: string, check: (p: string) => boolean, aiClients: Record<string, boolean> }} ctx
 */
export function probeHeadlessRunners({ env, osName, check, aiClients }) {
  const runners = {
    claudeCli: findOnPath("claude", env, osName, check),
    codexCli: findOnPath("codex", env, osName, check),
    geminiCli: findOnPath("gemini", env, osName, check),
    agyCli: findOnPath("agy", env, osName, check) || Boolean(aiClients.antigravity),
  };
  let recommendedRunner = "desktop-manual-only";
  if (runners.claudeCli) recommendedRunner = "claude-cli";
  else if (runners.codexCli) recommendedRunner = "codex-cli";
  else if (runners.agyCli) recommendedRunner = "agy-automation";
  else if (runners.geminiCli) recommendedRunner = "gemini-cli";

  const headlessCapable = recommendedRunner !== "desktop-manual-only";
  const hasDesktopOnly = Boolean((aiClients.claudeDesktop || aiClients.chatgptDesktop) && !headlessCapable);
  return { runners, headlessCapable, recommendedRunner, desktopOnlyWarning: hasDesktopOnly };
}
