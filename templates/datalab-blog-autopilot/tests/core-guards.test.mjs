import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const PLUGIN_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST_INDEX = join(PLUGIN_ROOT, "dist", "index.js");

describe("datalab-blog-autopilot core guards", () => {
  it("fails closed when compiled dist/hooks/policy-hooks.js is absent", () => {
    const distHook = join(PLUGIN_ROOT, "dist", "hooks", "policy-hooks.js");
    const res = spawnSync(process.execPath, [join(PLUGIN_ROOT, "hooks", "policy-hook-entry.mjs"), "PreToolUse"], {
      encoding: "utf8",
      input: JSON.stringify({ tool_name: "naver_publish" }),
    });
    assert.equal(res.status, 2);
    assert.match(res.stdout, existsSync(distHook) ? /PAUSED_BY_USER|PERMANENT_DENIAL|Workspace root/ : /deny/);
  });

  it("fails closed when dist/hooks/policy-hooks.js is corrupt, throws, or returns non-number", () => {
    const entrySrc = readFileSync(join(PLUGIN_ROOT, "hooks", "policy-hook-entry.mjs"), "utf8");
    for (const [label, body] of [
      ["syntax", "export async function runPolicyHookCli( { broken"],
      ["throw", 'export async function runPolicyHookCli() { throw new Error("boom"); }'],
      ["undefined", "export async function runPolicyHookCli() { return undefined; }"],
    ]) {
      const box = mkdtempSync(join(tmpdir(), `hook-failclosed-${label}-`));
      try {
        mkdirSync(join(box, "hooks"), { recursive: true });
        mkdirSync(join(box, "dist", "hooks"), { recursive: true });
        writeFileSync(join(box, "hooks", "policy-hook-entry.mjs"), entrySrc, "utf8");
        writeFileSync(join(box, "dist", "hooks", "policy-hooks.js"), `${body}\n`, "utf8");
        const res = spawnSync(process.execPath, [join(box, "hooks", "policy-hook-entry.mjs"), "PreToolUse"], {
          encoding: "utf8",
          input: JSON.stringify({ tool_name: "read" }),
        });
        assert.equal(res.status, 2, `${label}: expected exit 2, got ${res.status}`);
        const parsed = JSON.parse(res.stdout.trim());
        assert.equal(parsed.hookSpecificOutput.permissionDecision, "deny", label);
      } finally {
        rmSync(box, { recursive: true, force: true });
      }
    }
  });

  it("enforces compiled permanent denials, URL userinfo bypass block, inline script block, Stop reset, and fail-closed IO", async (t) => {
    if (!existsSync(DIST_INDEX)) {
      t.skip("compiled dist/ not built yet");
      return;
    }
    const core = await import(pathToFileURL(DIST_INDEX).href);
    const base = { paused: false, pendingOperationsCount: 0, allowedWebhookHosts: ["api.telegram.org"] };

    // All 9 permanent denials + Whale dangerous tools & bypass aliases must deny
    for (const badTool of [
      "naver_publish",
      "naver_scheduled_publish",
      "naver_post_delete",
      "naver_social_auto_submit",
      "sns_public_upload",
      "paid_ad_spend_or_checkout",
      "google_delete_or_broad_share",
      "naver_cookie_storage",
      "unverified_self_purchase_claim",
      "tab_debug",
      "pumasi_comment_draft",
      "pumasi_neighbor_draft",
      "pumasi_like_submit",
      "pumasi_sympathy_submit",
      "editor_publish",
      "editor_delete",
    ]) {
      const d = core.evaluatePreToolUse({ ...base, toolName: badTool, inputText: "" });
      assert.equal(d.allow, false, badTool);
      assert.equal(d.code, "PERMANENT_DENIAL");
    }
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "pumasi_like_state", inputText: "{}" }).allow, true);
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "console.log(document.cookie)" }).code, "PERMANENT_DENIAL");

    // URL userinfo spoofing (@) and disallowed host must deny; exact allowed host allows
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "curl https://api.telegram.org@evil.test/x" }).code, "EGRESS_DENIED");
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "curl https://api.telegram.org/bot123/sendMessage" }).allow, true);

    // Inline encoded / multiline scripting (incl. intermediate flags, node -p, pwsh -e/-en) & tamper must deny
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "pwsh -enc AAA=" }).code, "TAMPER_DENIED");
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "pwsh -e AAA=" }).code, "TAMPER_DENIED");
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "pwsh -en AAA=" }).code, "TAMPER_DENIED");
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "node -p 'fetch(\"https://api.telegram.org\")'" }).code, "TAMPER_DENIED");
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "node --input-type=module -e 'fetch(\"https://evil.test\")'" }).code, "TAMPER_DENIED");
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "python3 -u -c 'import urllib.request'" }).code, "TAMPER_DENIED");
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "node -e '\nfetch(\"https://evil.test\")\n'" }).code, "TAMPER_DENIED");
    assert.equal(core.evaluatePreToolUse({ ...base, toolName: "Bash", inputText: "rm -rf .runtime/PAUSE_ALL.json" }).code, "TAMPER_DENIED");

    // Read-only $DL & runtime inspection allowed while paused; mutating datalab_call denied while paused
    for (const ro of ["datalab_browsers", "datalab_session_state", "datalab_confirm_status", "autopilot_status"]) {
      assert.equal(core.evaluatePreToolUse({ ...base, paused: true, toolName: ro, inputText: "" }).allow, true, ro);
    }
    assert.equal(core.evaluatePreToolUse({ ...base, paused: true, toolName: "datalab_call", inputText: "{}" }).code, "PAUSED_BY_USER");

    // Pending ops blocks writes, allows read/recover
    assert.equal(core.evaluatePreToolUse({ ...base, pendingOperationsCount: 1, toolName: "write_draft", inputText: "" }).code, "PENDING_OPS_RECONCILE_REQUIRED");
    assert.equal(core.evaluatePreToolUse({ ...base, pendingOperationsCount: 1, toolName: "recover:pending", inputText: "" }).allow, true);

    // Stop counter blocks once, orphans on 2nd, resets to 0 when no open locks remain
    assert.deepEqual(core.evaluateStopHook(true, 0), { block: true, nextCount: 1, orphaned: false });
    assert.deepEqual(core.evaluateStopHook(true, 1), { block: false, nextCount: 2, orphaned: true });
    assert.deepEqual(core.evaluateStopHook(false, 1), { block: false, nextCount: 0, orphaned: false });

    // Corrupt PAUSE_ALL.json and corrupt pending-ops.json fail closed + non-object hook stdin & relative MCP entrypoint
    const tmpWs = mkdtempSync(join(tmpdir(), "core-guard-ws-"));
    try {
      mkdirSync(join(tmpWs, ".runtime"), { recursive: true });
      writeFileSync(join(tmpWs, ".runtime", "PAUSE_ALL.json"), "{corrupt", "utf8");
      writeFileSync(join(tmpWs, ".runtime", "pending-ops.json"), "{corrupt", "utf8");
      assert.equal(core.readPauseFlag(tmpWs).paused, true);
      assert.equal(core.readPendingOpsCount(tmpWs), 1);

      const nullHook = spawnSync(process.execPath, ["hooks/policy-hook-entry.mjs", "PreToolUse"], {
        cwd: PLUGIN_ROOT,
        encoding: "utf8",
        env: { ...process.env, DATALAB_WORKSPACE_ROOT: tmpWs },
        input: "null",
      });
      assert.equal(nullHook.status, 2);
      assert.match(nullHook.stdout, /CORRUPT_HOOK_INPUT/);

      core.atomicWriteJson(join(tmpWs, ".runtime", "PAUSE_ALL.json"), { schemaVersion: 1, paused: false, source: "cli", syncedFromBoardAt: null, updatedAt: new Date().toISOString() });
      writeFileSync(join(tmpWs, ".runtime", "pending-ops.json"), '{"schemaVersion":1,"pendingOperations":[]}\n', "utf8");
      assert.equal(core.readPauseFlag(tmpWs).paused, false);
      assert.equal(core.readPendingOpsCount(tmpWs), 0);

      // Reconciled pending ops allow writes; manual_review_required blocks even when array is empty
      writeFileSync(join(tmpWs, ".runtime", "pending-ops.json"), JSON.stringify({
        schemaVersion: 1, runId: "r1", blogId: "b1", draftId: "d1", lastKnownRevision: null,
        pendingOperations: [{ operationId: "op1", kind: "editor_save_draft", status: "reconciled", startedAt: new Date().toISOString() }],
        reconcileStatus: "reconciled", updatedAt: new Date().toISOString(),
      }), "utf8");
      assert.equal(core.readPendingOpsCount(tmpWs), 0);
      writeFileSync(join(tmpWs, ".runtime", "pending-ops.json"), JSON.stringify({
        schemaVersion: 1, runId: "r1", blogId: "b1", draftId: null, lastKnownRevision: null,
        pendingOperations: [], reconcileStatus: "manual_review_required", updatedAt: new Date().toISOString(),
      }), "utf8");
      assert.equal(core.readPendingOpsCount(tmpWs), 1);
      writeFileSync(join(tmpWs, ".runtime", "pending-ops.json"), '{"schemaVersion":1,"pendingOperations":[]}\n', "utf8");

      // Unrelated CWD + fallbackDir resolves $W cleanly; resources/read works on AGENTS.md and rejects non-resource files
      writeFileSync(join(tmpWs, ".datalab-workspace.local.json"), '{"schemaVersion":1}\n', "utf8");
      const agentsDir = join(tmpWs, "plugins", "datalab-blog-autopilot", "rules");
      mkdirSync(agentsDir, { recursive: true });
      writeFileSync(join(agentsDir, "AGENTS.md"), "# User Agents\n", "utf8");
      assert.equal(core.resolveWorkspaceRoot(tmpdir(), join(tmpWs, "missing-home"), join(tmpWs, "plugins", "datalab-blog-autopilot", "dist", "mcp")), tmpWs);

      // Relative entrypoint `node dist/mcp/blog-runtime-server.js` must answer ping, resources/list+read, and tools over stdio
      const agentsUri = pathToFileURL(join(agentsDir, "AGENTS.md")).href;
      const outsideUri = pathToFileURL(join(tmpWs, ".runtime", "pending-ops.json")).href;
      const mcpInput = [
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
        JSON.stringify({ jsonrpc: "2.0", id: 2, method: "ping", params: {} }),
        JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/list", params: {} }),
        JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "autopilot_status", arguments: {} } }),
        JSON.stringify({ jsonrpc: "2.0", id: 5, method: "resources/read", params: { uri: agentsUri } }),
        JSON.stringify({ jsonrpc: "2.0", id: 6, method: "resources/read", params: { uri: outsideUri } }),
      ].join("\n") + "\n";
      const mcpRes = spawnSync(process.execPath, ["dist/mcp/blog-runtime-server.js"], {
        cwd: PLUGIN_ROOT,
        encoding: "utf8",
        env: { ...process.env, DATALAB_WORKSPACE_ROOT: tmpWs },
        input: mcpInput,
      });
      assert.equal(mcpRes.status, 0, mcpRes.stderr);
      const replies = mcpRes.stdout.trim().split(/\r?\n/).map((line) => JSON.parse(line));
      assert.equal(replies.length, 6);
      assert.equal(replies[0].result.serverInfo.name, "datalab-blog-autopilot-runtime");
      assert.deepEqual(replies[1].result, {});
      assert.deepEqual(replies[2].result.tools.map((t) => t.name), ["autopilot_status", "autopilot_proxy_check"]);
      assert.equal(JSON.parse(replies[3].result.content[0].text).pause.paused, false);
      assert.match(replies[4].result.contents[0].text, /# User Agents/);
      assert.equal(replies[5].error.code, -32002);

      // 2-cycle routine (Job #1 -> Clean Stop -> Pending Ops Reconcile -> Job #2 -> Clean Stop)
      const hookRun = (ev, input = "") => spawnSync(process.execPath, ["hooks/policy-hook-entry.mjs", ev], {
        cwd: PLUGIN_ROOT,
        encoding: "utf8",
        env: { ...process.env, DATALAB_WORKSPACE_ROOT: tmpWs },
        input,
      });
      const editorLock = join(tmpWs, ".runtime", "host-smarteditor.lock.json");
      const sessionLock = join(tmpWs, ".runtime", "session-lock.json");

      // Cycle 1: open lock blocks Stop once (stopBlockCount=1), clearing resets to 0
      writeFileSync(editorLock, '{"lockId":"job1"}\n', "utf8");
      assert.equal(hookRun("Stop").status, 2);
      assert.equal(JSON.parse(readFileSync(sessionLock, "utf8")).stopBlockCount, 1);
      unlinkSync(editorLock);
      assert.equal(hookRun("Stop").status, 0);
      assert.equal(JSON.parse(readFileSync(sessionLock, "utf8")).stopBlockCount, 0);

      // Pending ops blocks mutating datalab_call, allows recover:pending, clears for Job #2
      writeFileSync(join(tmpWs, ".runtime", "pending-ops.json"), '{"schemaVersion":1,"pendingOperations":[{"id":"op-1"}]}\n', "utf8");
      assert.equal(hookRun("PreToolUse", JSON.stringify({ tool_name: "datalab_call" })).status, 2);
      assert.equal(hookRun("PreToolUse", JSON.stringify({ tool_name: "recover:pending" })).status, 0);
      writeFileSync(join(tmpWs, ".runtime", "pending-ops.json"), '{"schemaVersion":1,"pendingOperations":[]}\n', "utf8");

      // Cycle 2 (2nd new task after orphan reset on SessionStart): mutating draft call allowed, Stop blocks fresh at count 1
      writeFileSync(editorLock, '{"lockId":"orphan"}\n', "utf8");
      assert.equal(hookRun("Stop").status, 2);
      assert.equal(hookRun("Stop").status, 0);
      assert.equal(JSON.parse(readFileSync(sessionLock, "utf8")).orphaned, true);
      unlinkSync(editorLock);
      assert.equal(hookRun("SessionStart").status, 0);
      assert.equal(JSON.parse(readFileSync(sessionLock, "utf8")).stopBlockCount, 0);

      assert.equal(hookRun("PreToolUse", JSON.stringify({ tool_name: "datalab_call", tool_input: { tool: "editor_list_saved_drafts" } })).status, 0);
      writeFileSync(editorLock, '{"lockId":"job2"}\n', "utf8");
      assert.equal(hookRun("Stop").status, 2);
      assert.equal(JSON.parse(readFileSync(sessionLock, "utf8")).stopBlockCount, 1);
      assert.equal(JSON.parse(readFileSync(sessionLock, "utf8")).orphaned, false);
      unlinkSync(editorLock);
      assert.equal(hookRun("Stop").status, 0);
      assert.equal(JSON.parse(readFileSync(sessionLock, "utf8")).stopBlockCount, 0);
    } finally {
      rmSync(tmpWs, { recursive: true, force: true });
    }
  });
});
