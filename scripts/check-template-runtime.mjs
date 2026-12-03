#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDirectRun, repoRootFrom } from "./lib/fs-utils.mjs";

function runNpm(args, cwd) {
  const cmd = process.platform === "win32" ? (process.env.ComSpec || "cmd.exe") : "npm";
  const finalArgs = process.platform === "win32" ? ["/d", "/s", "/c", "npm.cmd", ...args] : args;
  const res = spawnSync(cmd, finalArgs, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, npm_config_update_notifier: "false" },
  });
  return { ok: res.status === 0, status: res.status ?? 1, stdout: res.stdout ?? "", stderr: res.stderr ?? "" };
}

/**
 * Copy templates/datalab-blog-autopilot to a clean temp dir, install devDeps, and run `npm run check`.
 * @param {string} rootDir
 */
export function checkTemplateRuntime(rootDir) {
  const src = join(rootDir, "templates", "datalab-blog-autopilot");
  if (!existsSync(join(src, "package.json"))) {
    return { ok: false, error: "templates/datalab-blog-autopilot/package.json missing" };
  }
  const tmpDir = mkdtempSync(join(tmpdir(), "autopilot-tpl-rt-"));
  const workDir = join(tmpDir, "datalab-blog-autopilot");
  try {
    cpSync(src, workDir, {
      recursive: true,
      filter: (p) => !/(?:^|[\\/])(?:node_modules|dist)(?:$|[\\/])/.test(p),
    });
    const inst = runNpm(["install", "--no-audit", "--no-fund"], workDir);
    if (!inst.ok) {
      return { ok: false, error: `npm install failed (${inst.status}): ${inst.stderr.trim() || inst.stdout.trim()}` };
    }
    const chk = runNpm(["run", "check"], workDir);
    if (!chk.ok) {
      return { ok: false, error: `npm run check failed (${chk.status}): ${chk.stderr.trim() || chk.stdout.trim()}` };
    }
    return { ok: true, output: chk.stdout.trim() };
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (isDirectRun(import.meta.url)) {
  const res = checkTemplateRuntime(repoRootFrom(import.meta.url, 1));
  if (!res.ok) {
    console.error(`check-template-runtime: FAIL: ${res.error}`);
    process.exit(1);
  }
  console.log("check-template-runtime: PASS (template typecheck, build, and core-guards tests passed)");
}
