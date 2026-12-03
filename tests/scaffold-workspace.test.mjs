import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { repoRootFrom } from "../scripts/lib/fs-utils.mjs";
import { auditGeneratedWorkspace } from "../skills/blog-autopilot-builder/scripts/audit-dod.mjs";
import { buildInitialHeadlessRunner, scaffoldWorkspace } from "../skills/blog-autopilot-builder/scripts/scaffold-workspace.mjs";
import { WORKSPACE_POINTER_FILE } from "../skills/blog-autopilot-builder/scripts/lib/probe-helpers.mjs";

const ROOT = repoRootFrom(import.meta.url, 1);
const CLI = join(ROOT, "skills/blog-autopilot-builder/scripts/scaffold-workspace.mjs");

describe("v2 minimal core skeleton & scaffold-workspace.mjs", () => {
  it("scaffolds minimal core skeleton, fails closed before build, and passes DoD once Phase 4-6 user layers are built", () => {
    const outer = mkdtempSync(join(tmpdir(), "autopilot-v2-"));
    const ws = join(outer, "데이터랩툴즈");
    const fakeHome = join(outer, "home");
    mkdirSync(fakeHome, { recursive: true });
    try {
      const cli = spawnSync(
        process.execPath,
        [CLI, "--workspace", ws, "--runner", "codex-cli", "--tier-b", "read_prep_manual_confirm", "--home", fakeHome],
        { encoding: "utf8" },
      );
      assert.equal(cli.status, 0, cli.stderr);
      const out = JSON.parse(cli.stdout);
      assert.equal(out.ok, true);
      assert.equal(out.copiedFiles <= 30, true);

      const gov = JSON.parse(readFileSync(join(out.pluginRoot, "governance.json"), "utf8"));
      assert.equal(gov.hostHookMatrix.tierB.enforcementMode, "read_prep_manual_confirm");
      assert.equal(gov.egressPolicy.denyInlineNetworkScripts, true);

      const runner = JSON.parse(readFileSync(join(ws, ".runtime", "headless-runner.json"), "utf8"));
      assert.equal(runner.runnerType, "codex-cli");
      assert.equal(runner.browserRecovery.sidePanelRequired, true);

      const pause = JSON.parse(readFileSync(join(ws, ".runtime", "PAUSE_ALL.json"), "utf8"));
      assert.equal(pause.paused, true);
      assert.equal(JSON.parse(readFileSync(join(fakeHome, WORKSPACE_POINTER_FILE), "utf8")).workspaceRoot, ws);

      // policy-hook-entry.mjs must fail closed (exit 2 + deny) before npm run build compiles dist/
      const hookRes = spawnSync(
        process.execPath,
        [join(out.pluginRoot, "hooks", "policy-hook-entry.mjs"), "PreToolUse"],
        { encoding: "utf8", input: JSON.stringify({ tool_name: "write_draft" }) },
      );
      assert.equal(hookRes.status, 2);
      assert.match(hookRes.stdout, /deny/);

      // Simulate user-built Phase 4-6 layers on top of the minimal core skeleton -> auditGeneratedWorkspace passes
      for (const dir of ["dist/hooks", "dist/mcp", "docs", "agents"]) mkdirSync(join(out.pluginRoot, dir), { recursive: true });
      writeFileSync(join(out.pluginRoot, "dist", "hooks", "policy-hooks.js"), "export {};\n");
      writeFileSync(join(out.pluginRoot, "dist", "mcp", "blog-runtime-server.js"), "export {};\n");
      for (const doc of ["INSTALL_GUIDE.md", "TROUBLESHOOTING.md", "ROLLBACK_GUIDE.md"]) {
        writeFileSync(join(out.pluginRoot, "docs", doc), `# ${doc}\n`);
      }
      for (let i = 1; i <= 9; i += 1) writeFileSync(join(out.pluginRoot, "rules", `user-rule-${i}.md`), `# Rule ${i}\n`);
      for (let i = 1; i <= 11; i += 1) {
        mkdirSync(join(out.pluginRoot, "skills", `user-skill-${i}`), { recursive: true });
        writeFileSync(join(out.pluginRoot, "skills", `user-skill-${i}`, "SKILL.md"), `# Skill ${i}\n`);
      }
      for (let i = 1; i <= 5; i += 1) writeFileSync(join(out.pluginRoot, "agents", `agent-${i}.md`), `# Agent ${i}\n`);

      const audit = auditGeneratedWorkspace(ws);
      assert.equal(audit.ok, true, audit.errors.join("; "));
      assert.equal(audit.metrics.skills, 11);
      assert.equal(audit.metrics.agents, 5);
      assert.equal(audit.metrics.rules, 9);
    } finally {
      rmSync(outer, { recursive: true, force: true });
    }
  });

  it("preserves user-owned rules, skills, package deps, hooks, governance Tier-B, profiles, PAUSE_ALL, and notify-secrets on --upgrade-safe", () => {
    const outer = mkdtempSync(join(tmpdir(), "autopilot-v2-upg-"));
    const ws = join(outer, "ws");
    const fakeHome = join(outer, "home");
    mkdirSync(fakeHome, { recursive: true });
    try {
      const first = scaffoldWorkspace({ workspaceRoot: ws, runnerType: "desktop-manual-only", tierBMode: "read_prep_manual_confirm", homeDir: fakeHome });
      assert.equal(buildInitialHeadlessRunner("desktop-manual-only").desktopOnlyFallback, "LOGIN_CATCHUP_INTERACTIVE");

      const agentsPath = join(first.pluginRoot, "rules", "AGENTS.md");
      writeFileSync(agentsPath, `${readFileSync(agentsPath, "utf8")}\n<!-- user-edit -->\n`);
      writeFileSync(join(first.pluginRoot, "rules", "custom-voice.md"), "# User Voice\n");
      const pkg = JSON.parse(readFileSync(join(first.pluginRoot, "package.json"), "utf8"));
      pkg.dependencies = { zod: "^3.24.0" };
      pkg.scripts.custom = "echo hi";
      writeFileSync(join(first.pluginRoot, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);
      const hookPath = join(first.pluginRoot, "src", "hooks", "policy-hooks.ts");
      writeFileSync(hookPath, `${readFileSync(hookPath, "utf8")}\n// custom-hook\n`);
      const gov = JSON.parse(readFileSync(join(first.pluginRoot, "governance.json"), "utf8"));
      gov.egressPolicy.allowedWebhookHosts.push("hooks.custom.test");
      gov.executionLimits.maxTurns = 12;
      writeFileSync(join(first.pluginRoot, "governance.json"), `${JSON.stringify(gov, null, 2)}\n`);

      mkdirSync(join(first.pluginRoot, "skills", "blog-write"), { recursive: true });
      writeFileSync(join(first.pluginRoot, "skills", "blog-write", "SKILL.md"), "# User Skill\n");
      mkdirSync(join(ws, "profiles", "myblog"), { recursive: true });
      writeFileSync(join(ws, "profiles", "myblog", "rev-0001.json"), '{"blogId":"myblog"}\n');
      writeFileSync(join(ws, ".runtime", "notify-secrets.json"), '{"schemaVersion":1,"telegram":null}\n');
      writeFileSync(join(ws, ".runtime", "PAUSE_ALL.json"), '{"schemaVersion":1,"paused":false,"source":"cli"}\n');

      const upg = scaffoldWorkspace({ workspaceRoot: ws, upgradeSafe: true, homeDir: fakeHome });
      assert.equal(upg.tierBMode, "read_prep_manual_confirm");
      assert.equal(readFileSync(agentsPath, "utf8").includes("<!-- user-edit -->"), true);
      assert.equal(existsSync(join(first.pluginRoot, "rules", "custom-voice.md")), true);
      assert.equal(JSON.parse(readFileSync(join(first.pluginRoot, "package.json"), "utf8")).dependencies.zod, "^3.24.0");
      assert.equal(JSON.parse(readFileSync(join(first.pluginRoot, "package.json"), "utf8")).scripts.custom, "echo hi");
      assert.equal(readFileSync(hookPath, "utf8").includes("// custom-hook"), true);
      const upgGov = JSON.parse(readFileSync(join(first.pluginRoot, "governance.json"), "utf8"));
      assert.equal(upgGov.hostHookMatrix.tierB.enforcementMode, "read_prep_manual_confirm");
      assert.equal(upgGov.egressPolicy.allowedWebhookHosts.includes("hooks.custom.test"), true);
      assert.equal(upgGov.executionLimits.maxTurns, 12);
      assert.equal(existsSync(join(first.pluginRoot, "skills", "blog-write", "SKILL.md")), true);
      assert.equal(existsSync(join(ws, "profiles", "myblog", "rev-0001.json")), true);
      assert.equal(existsSync(join(ws, ".runtime", "notify-secrets.json")), true);
      assert.equal(JSON.parse(readFileSync(join(ws, ".runtime", "PAUSE_ALL.json"), "utf8")).paused, false);

      assert.throws(() => scaffoldWorkspace({ workspaceRoot: "   " }), /non-empty/);
      assert.throws(() => scaffoldWorkspace({ workspaceRoot: ws, tierBMode: "bad" }), /Invalid --tier-b/);
      assert.throws(() => buildInitialHeadlessRunner("bad-runner"), /Unsupported runnerType/);
      assert.throws(
        () => scaffoldWorkspace({ workspaceRoot: ws, homeDir: fakeHome, templateRoot: join(outer, "missing-tpl") }),
        /--template-root/,
      );

      // Verify --template-root CLI flag + sibling plugin template discovery for standalone skill copies
      const cliWs = join(outer, "ws-cli-tpl");
      const cliRes = spawnSync(
        process.execPath,
        [CLI, "--workspace", cliWs, "--home", fakeHome, "--template-root", join(ROOT, "templates", "datalab-blog-autopilot")],
        { encoding: "utf8" },
      );
      assert.equal(cliRes.status, 0, cliRes.stderr);
      assert.equal(JSON.parse(cliRes.stdout).ok, true);
    } finally {
      rmSync(outer, { recursive: true, force: true });
    }
  });
});
