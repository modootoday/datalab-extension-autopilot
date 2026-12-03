import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { auditGeneratedWorkspace } from "../../skills/blog-autopilot-builder/scripts/audit-dod.mjs";
import { scaffoldWorkspace } from "../../skills/blog-autopilot-builder/scripts/scaffold-workspace.mjs";

const BUILDER_SCRIPTS = "skills/blog-autopilot-builder/scripts";
const CORE_TPL = "templates/datalab-blog-autopilot";

function seedCompletedPluginLayer(ws) {
  const pRoot = join(ws, "plugins", "datalab-blog-autopilot");
  const w = (rel, txt) => {
    const abs = join(pRoot, rel);
    mkdirSync(join(abs, ".."), { recursive: true });
    writeFileSync(abs, txt, "utf8");
  };
  const rules = [
    ["ai-human-boundary", true], ["harness-governance", true], ["board-confirm-workflow", true],
    ["media-engine-priority", false], ["content-evidence-and-injection", false], ["blog-composition-and-breath", false],
    ["seo-titles-and-strategy", false], ["budget-and-locks", false], ["receipts-and-rollback", false],
  ];
  for (const [r, on] of rules) w(`rules/${r}.md`, `---\nname: ${r}\nalwaysOn: ${on}\n---\n# ${r}\n`);
  for (let i = 1; i <= 11; i++) w(`skills/s-${i}/SKILL.md`, `---\nname: s-${i}\ndescription: sk\n---\n# s-${i}\n`);
  for (let i = 1; i <= 5; i++) w(`agents/a-${i}.md`, `---\nname: a-${i}\n---\n# a-${i}\n`);
  for (const d of ["INSTALL_GUIDE.md", "TROUBLESHOOTING.md", "ROLLBACK_GUIDE.md"]) w(`docs/${d}`, `# ${d}\n`);
  w("dist/hooks/policy-hooks.js", "export async function runPolicyHookCli(){ return 0; }\n");
  w("dist/mcp/blog-runtime-server.js", "export function handleMcpRequest(){ return null; }\n");
  return pRoot;
}

export const CORE_CI_RUNNERS = {
  "ci-scaffold-matrix"(rootDir, runDir) {
    const fakeHome = join(runDir, "scaffold-home");
    const tplRoot = join(rootDir, CORE_TPL);
    const runners = ["claude-cli", "codex-cli", "gemini-cli", "agy-automation", "desktop-manual-only"];
    const tierBs = ["mcp_proxy_only", "read_prep_manual_confirm"];
    let built = 0;
    for (const r of runners) {
      for (const tb of tierBs) {
        const ws = join(runDir, "scaf", `${r}-${tb}`);
        const res = scaffoldWorkspace({ workspaceRoot: ws, homeDir: fakeHome, runnerType: r, tierBMode: tb, templateRoot: tplRoot });
        assert.equal(res.ok, true);
        built += 1;
      }
    }
    const upWs = join(runDir, "scaf", "codex-cli-mcp_proxy_only");
    const customRule = join(upWs, "plugins", "datalab-blog-autopilot", "rules", "custom-user.md");
    const secretFile = join(upWs, ".runtime", "notify-secrets.json");
    mkdirSync(join(customRule, ".."), { recursive: true });
    writeFileSync(customRule, "# KEEP\n", "utf8");
    writeFileSync(secretFile, '{"keep":true}\n', "utf8");
    scaffoldWorkspace({ workspaceRoot: upWs, homeDir: fakeHome, upgradeSafe: true, templateRoot: tplRoot });
    assert.equal(readFileSync(customRule, "utf8"), "# KEEP\n");
    assert.equal(readFileSync(secretFile, "utf8"), '{"keep":true}\n');
    return { status: "VERIFIED", pass: true, command: "scaffoldWorkspace 5x2 + upgradeSafe", observedOutput: { combos: built, upgradeSafePreserved: true } };
  },

  "ci-state-machine"(rootDir, runDir) {
    const cli = join(rootDir, BUILDER_SCRIPTS, "state-machine.mjs");
    const ws = join(runDir, "sm-ws");
    const homeDir = join(runDir, "sm-home");
    mkdirSync(ws, { recursive: true });
    mkdirSync(homeDir, { recursive: true });
    const env = { ...process.env, HOME: homeDir, USERPROFILE: homeDir };
    const runSm = (...args) => JSON.parse(execFileSync(process.execPath, [cli, ...args], { env, encoding: "utf8" }));
    runSm("init", "--workspace", ws);
    runSm("pointer", "--workspace", ws, "--home", homeDir);
    assert.equal(existsSync(join(homeDir, ".datalab-autopilot-workspace.json")), true);
    for (const ph of ["0", "1", "2", "3", "4.1", "4.2", "4.3", "4", "5", "5.5", "6"]) {
      runSm("save", "--workspace", ws, "--phase", ph);
    }
    const stConfirm3 = runSm("status", "--workspace", ws);
    assert.equal(stConfirm3.nextPhase, "CONFIRM_3");
    const badHome = spawnSync(process.execPath, [cli, "pointer", "--workspace", ws, "--home", "   "], { env, encoding: "utf8" });
    assert.equal(badHome.status, 1);
    return { status: "VERIFIED", pass: true, command: "state-machine init/pointer --home/save/CONFIRM_3", observedOutput: { nextPhase: stConfirm3.nextPhase, emptyHomeExit: badHome.status } };
  },

  "ci-probe-env"(rootDir, runDir) {
    const homeDir = join(runDir, "probe-home");
    mkdirSync(homeDir, { recursive: true });
    const env = { ...process.env, HOME: homeDir, USERPROFILE: homeDir };
    const out = JSON.parse(execFileSync(process.execPath, [join(rootDir, BUILDER_SCRIPTS, "probe-env.mjs"), "--json"], { env, encoding: "utf8" }));
    assert.equal(out.schema, "blog-autopilot-probe-v2");
    assert.equal(out.readOnly, true);
    return { status: "VERIFIED", pass: true, command: "probe-env.mjs --json", observedOutput: { schema: out.schema, os: out.os, workspace: Boolean(out.workspace?.workspaceRoot) } };
  },

  "ci-audit-dod"(rootDir, runDir) {
    const ws = join(runDir, "dod-ws");
    const homeDir = join(runDir, "dod-home");
    mkdirSync(homeDir, { recursive: true });
    scaffoldWorkspace({ workspaceRoot: ws, homeDir, runnerType: "codex-cli", tierBMode: "mcp_proxy_only", templateRoot: join(rootDir, CORE_TPL) });
    const pRoot = seedCompletedPluginLayer(ws);
    const passRes = auditGeneratedWorkspace(ws);
    assert.equal(passRes.ok, true, passRes.errors.join("; "));
    const leaked = join(pRoot, "dist", "leak.js");
    writeFileSync(leaked, `const k = "${["sk", "ant", "1234567890abcdefghijklmnop"].join("-")}";\n`, "utf8");
    const failRes = auditGeneratedWorkspace(ws);
    assert.equal(failRes.ok, false);
    rmSync(leaked, { force: true });
    return { status: "VERIFIED", pass: true, command: "auditGeneratedWorkspace pos+secret-neg", observedOutput: { passOk: passRes.ok, secretBlocked: !failRes.ok, metrics: passRes.metrics } };
  },

  "ci-template-fail-closed"(rootDir, runDir) {
    const ws = join(runDir, "tpl-fc-ws");
    const homeDir = join(runDir, "tpl-fc-home");
    mkdirSync(homeDir, { recursive: true });
    scaffoldWorkspace({ workspaceRoot: ws, homeDir, runnerType: "codex-cli", tierBMode: "mcp_proxy_only", templateRoot: join(rootDir, CORE_TPL) });
    const pRoot = join(ws, "plugins", "datalab-blog-autopilot");
    const entry = join(pRoot, "hooks", "policy-hook-entry.mjs");
    const hookDist = join(pRoot, "dist", "hooks", "policy-hooks.js");
    const env = { ...process.env, HOME: homeDir, USERPROFILE: homeDir };
    const invoke = () => spawnSync(process.execPath, [entry, "PreToolUse"], { input: "{}", encoding: "utf8", env });

    const rMissing = invoke();
    assert.equal(rMissing.status, 2);
    mkdirSync(join(hookDist, ".."), { recursive: true });
    writeFileSync(hookDist, "export function {", "utf8");
    const rSyntax = invoke();
    assert.equal(rSyntax.status, 2);
    writeFileSync(hookDist, 'export async function runPolicyHookCli(){ return "bad"; }\n', "utf8");
    const rNonInt = invoke();
    assert.equal(rNonInt.status, 2);
    writeFileSync(join(ws, ".runtime", "PAUSE_ALL.json"), '{"schemaVersion":1,"paused":true}\n', "utf8");
    cpSync(join(rootDir, CORE_TPL, "governance.json"), join(pRoot, "governance.json"));
    return { status: "VERIFIED", pass: true, command: "policy-hook-entry fail-closed x3", observedOutput: { missing: rMissing.status, syntax: rSyntax.status, nonInt: rNonInt.status } };
  },
};
