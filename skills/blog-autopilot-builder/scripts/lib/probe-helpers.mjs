import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { accessSync, constants, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, posix, win32 } from "node:path";

export const WORKSPACE_POINTER_FILE = ".datalab-autopilot-workspace.json";
export const HELPER_EXTENSION_ID = "ldoknfkedngbdfgdkeicojmhnojgpdcb";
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

export function queryWinDocumentsDir(run, home, env) {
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
    const root = typeof parsed?.workspaceRoot === "string" ? parsed.workspaceRoot.trim() : "";
    if (root && check(root)) {
      return { workspaceRoot: root, updatedAt: parsed.updatedAt ?? null };
    }
  } catch {
    return null;
  }
  return null;
}

function browserBinaryMap(osName, env) {
  const localAppData = env.LOCALAPPDATA ?? "";
  if (osName === "win32") {
    return {
      chrome: { paths: ["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", ...(localAppData ? [win32.join(localAppData, "Google\\Chrome\\Application\\chrome.exe")] : [])], cmds: ["google-chrome", "chrome"] },
      msedge: { paths: ["C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe", ...(localAppData ? [win32.join(localAppData, "Microsoft\\Edge\\Application\\msedge.exe")] : [])], cmds: ["microsoft-edge", "msedge"] },
      whale: { paths: ["C:\\Program Files\\Naver\\Naver Whale\\Application\\whale.exe", "C:\\Program Files (x86)\\Naver\\Naver Whale\\Application\\whale.exe", ...(localAppData ? [win32.join(localAppData, "Naver\\Naver Whale\\Application\\whale.exe")] : [])], cmds: ["naver-whale"] },
    };
  }
  if (osName === "darwin") {
    return {
      chrome: { paths: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"], cmds: ["google-chrome"] },
      msedge: { paths: ["/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"], cmds: ["microsoft-edge"] },
      whale: { paths: ["/Applications/Whale.app/Contents/MacOS/Whale"], cmds: [] },
    };
  }
  return {
    chrome: { paths: [], cmds: ["google-chrome", "chromium", "chromium-browser", "chrome"] },
    msedge: { paths: [], cmds: ["microsoft-edge", "msedge"] },
    whale: { paths: ["/opt/naver/whale/whale"], cmds: ["naver-whale-stable", "naver-whale"] },
  };
}

function findBrowserBinaryFor(browser, osName, env, check) {
  const spec = browserBinaryMap(osName, env)[browser];
  if (!spec) return null;
  for (const p of spec.paths) if (check(p)) return p;
  for (const cmd of spec.cmds) if (findOnPath(cmd, env, osName, check)) return cmd;
  return null;
}

/**
 * Probe Chromium browser binary for headless infographic rendering & profile recovery.
 * @param {string} osName
 * @param {Record<string, string | undefined>} env
 * @param {(p: string) => boolean} check
 */
export function probeBrowserBinary(osName, env, check) {
  const map = browserBinaryMap(osName, env);
  for (const key of ["chrome", "msedge", "whale"]) {
    for (const p of map[key].paths) if (check(p)) return p;
  }
  for (const bin of ["google-chrome", "chromium", "chromium-browser", "microsoft-edge", "msedge", "chrome", "naver-whale-stable", "naver-whale"]) {
    if (findOnPath(bin, env, osName, check)) return bin;
  }
  return null;
}

/**
 * Enumerate existing Chromium/Edge/Whale profiles plus DataLab Helper extension presence.
 * @param {string} osName
 * @param {string} home
 * @param {Record<string, string | undefined>} env
 * @param {(p: string) => boolean} check
 * @param {(p: string) => string[]} listDir
 */
export function probeBrowserProfiles(osName, home, env, check, listDir = safeListDir) {
  const join = joinFor(osName);
  const localAppData = env.LOCALAPPDATA ?? join(home, "AppData", "Local");
  const roots =
    osName === "win32"
      ? [
          { browser: "chrome", userDataDir: join(localAppData, "Google", "Chrome", "User Data") },
          { browser: "msedge", userDataDir: join(localAppData, "Microsoft", "Edge", "User Data") },
          { browser: "whale", userDataDir: join(localAppData, "Naver", "Naver Whale", "User Data") },
        ]
      : osName === "darwin"
        ? [
            { browser: "chrome", userDataDir: join(home, "Library", "Application Support", "Google", "Chrome") },
            { browser: "msedge", userDataDir: join(home, "Library", "Application Support", "Microsoft Edge") },
            { browser: "whale", userDataDir: join(home, "Library", "Application Support", "Naver", "Whale") },
          ]
        : [
            { browser: "chrome", userDataDir: join(home, ".config", "google-chrome") },
            { browser: "msedge", userDataDir: join(home, ".config", "microsoft-edge") },
            { browser: "whale", userDataDir: join(home, ".config", "naver-whale") },
          ];

  const found = [];
  for (const { browser, userDataDir } of roots) {
    if (!check(userDataDir)) continue;
    const profiles = listDir(userDataDir).filter((name) => /^(?:Default|Profile \d+)$/.test(name)).sort();
    if (profiles.length > 0) {
      const helperProfiles = profiles.filter((p) => check(join(userDataDir, p, "Extensions", HELPER_EXTENSION_ID)));
      found.push({ browser, binary: findBrowserBinaryFor(browser, osName, env, check), userDataDir, profiles, helperProfiles });
    }
  }
  return found;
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
    agyCli: findOnPath("agy", env, osName, check),
  };
  let recommendedRunner = "desktop-manual-only";
  if (runners.claudeCli) recommendedRunner = "claude-cli";
  else if (runners.codexCli) recommendedRunner = "codex-cli";
  else if (runners.agyCli) recommendedRunner = "agy-automation";
  else if (runners.geminiCli) recommendedRunner = "gemini-cli";

  const headlessCapable = recommendedRunner !== "desktop-manual-only";
  const hasDesktopOnly = Boolean((aiClients.claudeDesktop || aiClients.chatgptDesktop || aiClients.antigravity) && !headlessCapable);
  return { runners, headlessCapable, recommendedRunner, desktopOnlyWarning: hasDesktopOnly };
}
