import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluatePreToolUse, evaluateStopHook } from "../domain/governance-guard.js";
import { atomicWriteJson, readPauseFlag, readPendingOpsCount, resolveWorkspaceRoot } from "../platform/workspace-locator.js";

function readStdinSafe(): { ok: boolean; text: string } {
  try {
    return { ok: true, text: readFileSync(0, "utf8") };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    return code === "EOF" ? { ok: true, text: "" } : { ok: false, text: "" };
  }
}

function appendAuditLog(workspaceRoot: string, event: string, payload: unknown): void {
  const logFile = join(workspaceRoot, ".runtime", "hook-events.jsonl");
  mkdirSync(dirname(logFile), { recursive: true });
  const digest = createHash("sha256").update(JSON.stringify(payload), "utf8").digest("hex");
  appendFileSync(logFile, `${JSON.stringify({ ts: new Date().toISOString(), event, digest })}\n`, "utf8");
}

function emitDeny(eventName: string, reason: string): number {
  process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: eventName, permissionDecision: "deny", permissionDecisionReason: reason } })}\n`);
  return 2;
}

/**
 * Execute PreToolUse / PostToolUse / Stop / SessionStart hook logic (fail-closed).
 */
export async function runPolicyHookCli(args: string[]): Promise<number> {
  const eventName = args[0] || "PreToolUse";
  const ws = resolveWorkspaceRoot(process.cwd(), homedir(), dirname(fileURLToPath(import.meta.url)));
  if (!ws) return emitDeny(eventName, "Workspace root $W could not be resolved.");

  if (eventName === "Stop") {
    const lockPath = join(ws, ".runtime", "session-lock.json");
    const hasOpenLocks = existsSync(join(ws, ".runtime", "host-smarteditor.lock.json"));
    let curCount = 0;
    if (existsSync(lockPath)) {
      try {
        const parsed = JSON.parse(readFileSync(lockPath, "utf8").replace(/^\uFEFF/, "")) as { stopBlockCount?: unknown };
        if (typeof parsed?.stopBlockCount === "number" && Number.isInteger(parsed.stopBlockCount) && parsed.stopBlockCount >= 0) {
          curCount = parsed.stopBlockCount;
        }
      } catch {
        curCount = 0;
      }
    }
    const decision = evaluateStopHook(hasOpenLocks, curCount);
    atomicWriteJson(lockPath, { schemaVersion: 1, sessionId: "active", lease: "default", runId: "active", blogId: "default", stopBlockCount: decision.nextCount, orphaned: decision.orphaned, updatedAt: new Date().toISOString() });
    appendAuditLog(ws, eventName, decision);
    if (decision.block) {
      process.stdout.write(`${JSON.stringify({ decision: "block", reason: "LOCK_ORPHANED_MANUAL_RECOVERY: finish or run recover:pending." })}\n`);
      return 2;
    }
    return 0;
  }

  const stdinRes = readStdinSafe();
  if (eventName !== "PreToolUse") {
    if (eventName === "SessionStart" && !existsSync(join(ws, ".runtime", "host-smarteditor.lock.json"))) {
      atomicWriteJson(join(ws, ".runtime", "session-lock.json"), {
        schemaVersion: 1, sessionId: "active", lease: "default", runId: "active", blogId: "default",
        stopBlockCount: 0, orphaned: false, updatedAt: new Date().toISOString(),
      });
    }
    appendAuditLog(ws, eventName, { ok: stdinRes.ok });
    return 0;
  }
  if (!stdinRes.ok) return emitDeny(eventName, "STDIN_READ_ERROR: failing closed on PreToolUse.");

  let parsed: { tool_name?: string; toolName?: string } = {};
  if (stdinRes.text.trim()) {
    try {
      const raw = JSON.parse(stdinRes.text.replace(/^\uFEFF/, ""));
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return emitDeny(eventName, "CORRUPT_HOOK_INPUT: expected JSON object payload.");
      }
      parsed = raw as { tool_name?: string; toolName?: string };
    } catch {
      return emitDeny(eventName, "CORRUPT_HOOK_INPUT: malformed JSON payload.");
    }
  }

  const govPath = join(ws, "plugins", "datalab-blog-autopilot", "governance.json");
  let allowedHosts: string[] = [];
  if (existsSync(govPath)) {
    try {
      const gov = JSON.parse(readFileSync(govPath, "utf8").replace(/^\uFEFF/, "")) as { egressPolicy?: { allowedWebhookHosts?: unknown } };
      if (!Array.isArray(gov?.egressPolicy?.allowedWebhookHosts)) {
        return emitDeny(eventName, "CORRUPT_GOVERNANCE: missing egressPolicy.allowedWebhookHosts.");
      }
      allowedHosts = gov.egressPolicy.allowedWebhookHosts.filter((h): h is string => typeof h === "string");
    } catch {
      return emitDeny(eventName, "CORRUPT_GOVERNANCE: failed to parse governance.json.");
    }
  }

  const pauseState = readPauseFlag(ws);
  const result = evaluatePreToolUse({
    toolName: parsed.tool_name || parsed.toolName || "",
    inputText: stdinRes.text,
    paused: pauseState.paused,
    pendingOperationsCount: readPendingOpsCount(ws),
    allowedWebhookHosts: allowedHosts,
  });
  appendAuditLog(ws, eventName, result);
  if (!result.allow) return emitDeny("PreToolUse", `${result.code}: ${result.reason}`);
  return 0;
}
