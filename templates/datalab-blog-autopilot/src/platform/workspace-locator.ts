import { randomUUID } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const WORKSPACE_POINTER_FILE = ".datalab-autopilot-workspace.json";
const RETRY_CODES = new Set(["EPERM", "EBUSY", "EACCES"]);

export interface PauseState {
  schemaVersion: 1;
  paused: boolean;
  source: "cli" | "google_sheet" | "local_xlsx" | "fail_closed_board_unreachable";
  syncedFromBoardAt: string | null;
  updatedAt: string;
}

export function atomicWriteJson(filePath: string, payload: unknown): void {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      renameSync(tmp, filePath);
      return;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? "";
      if (!RETRY_CODES.has(code) || attempt === 4) {
        if (RETRY_CODES.has(code)) {
          try {
            copyFileSync(tmp, filePath);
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

/**
 * Read PAUSE_ALL.json failing closed (paused: true) on missing, corrupt, or non-boolean JSON.
 */
export function readPauseFlag(workspaceRoot: string): PauseState {
  const file = join(workspaceRoot, ".runtime", "PAUSE_ALL.json");
  const fallback: PauseState = { schemaVersion: 1, paused: true, source: "fail_closed_board_unreachable", syncedFromBoardAt: null, updatedAt: new Date().toISOString() };
  if (!existsSync(file)) return { ...fallback, source: "cli" };
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, "")) as Partial<PauseState>;
    if (!parsed || typeof parsed !== "object" || typeof parsed.paused !== "boolean") return fallback;
    return { ...fallback, ...parsed, paused: parsed.paused };
  } catch {
    return fallback;
  }
}

/**
 * Evaluate pending operations in .runtime/pending-ops.json per locks.schema.json,
 * failing closed (>=1) on corrupt JSON or needs_reconcile / manual_review_required status.
 */
export function readPendingOpsCount(workspaceRoot: string): number {
  const file = join(workspaceRoot, ".runtime", "pending-ops.json");
  if (!existsSync(file)) return 0;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, "")) as {
      pendingOperations?: unknown;
      reconcileStatus?: unknown;
    };
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.pendingOperations)) return 1;
    const unresolved = parsed.pendingOperations.filter((op: unknown) => {
      if (!op || typeof op !== "object") return true;
      const st = (op as { status?: unknown }).status;
      return st !== "reconciled" && st !== "aborted";
    }).length;
    const status = parsed.reconcileStatus;
    if (status === "needs_reconcile" || status === "manual_review_required") return Math.max(1, unresolved);
    if (status !== undefined && status !== "clean" && status !== "reconciled" && status !== "aborted") {
      return Math.max(1, unresolved);
    }
    return unresolved;
  } catch {
    return 1;
  }
}

function walkMarkerAncestors(baseDir: string): string | null {
  let cur = resolve(baseDir);
  for (let i = 0; i < 8; i += 1) {
    if (existsSync(join(cur, ".datalab-workspace.local.json")) && existsSync(join(cur, ".runtime"))) {
      return cur;
    }
    const parent = dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return null;
}

/**
 * Resolve unified `$W` workspace root from env, ancestor marker (CWD or entry script dir), or home pointer.
 */
export function resolveWorkspaceRoot(startDir = process.cwd(), homeDir = homedir(), fallbackDir?: string): string | null {
  const envRoot = process.env.DATALAB_WORKSPACE_ROOT?.trim();
  if (envRoot && existsSync(envRoot)) return resolve(envRoot);

  const fromStart = walkMarkerAncestors(startDir);
  if (fromStart) return fromStart;

  if (fallbackDir) {
    const fromFallback = walkMarkerAncestors(fallbackDir);
    if (fromFallback) return fromFallback;
  }

  const pointerPath = join(resolve(homeDir), WORKSPACE_POINTER_FILE);
  if (existsSync(pointerPath)) {
    try {
      const parsed = JSON.parse(readFileSync(pointerPath, "utf8").replace(/^\uFEFF/, "")) as { workspaceRoot?: unknown };
      if (typeof parsed.workspaceRoot === "string" && parsed.workspaceRoot.trim() && existsSync(parsed.workspaceRoot.trim())) {
        return resolve(parsed.workspaceRoot.trim());
      }
    } catch {
      return null;
    }
  }
  return null;
}
