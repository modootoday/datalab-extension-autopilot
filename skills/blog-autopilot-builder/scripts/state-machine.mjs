#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const STATE_REL_PATH = ".runtime/bootstrap-state.json";
export const VALID_PHASES = [0, 1, 2, 3, 4, 5, 5.5, 6];

/**
 * Create a clean default bootstrap state structure.
 * @param {string} workspaceRoot
 */
export function createInitialState(workspaceRoot) {
  return {
    schemaVersion: 1,
    workspaceRoot: resolve(workspaceRoot),
    pluginRoot: join(resolve(workspaceRoot), "plugins", "datalab-blog-autopilot"),
    completedPhases: [],
    confirm1: null,
    confirm2: null,
    confirm3: null,
    liveMode: "PENDING_PROBE",
    handoffState: null,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Resolve state file path for a workspace root.
 * @param {string} workspaceRoot
 */
export function stateFilePath(workspaceRoot) {
  return join(resolve(workspaceRoot), STATE_REL_PATH);
}

/**
 * Read persisted bootstrap state, returning null if absent.
 * Throws a clear error if the persisted file is corrupt JSON.
 * @param {string} workspaceRoot
 */
export function readBootstrapState(workspaceRoot) {
  const file = stateFilePath(workspaceRoot);
  if (!existsSync(file)) return null;
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    throw new Error(`Corrupt bootstrap-state.json at ${file}: ${err.message}`);
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Corrupt bootstrap-state.json at ${file}: root must be a JSON object`);
  }
  if (parsed.completedPhases !== undefined && !Array.isArray(parsed.completedPhases)) {
    throw new Error(`Corrupt bootstrap-state.json at ${file}: completedPhases must be an array`);
  }
  return parsed;
}

/**
 * Atomically persist bootstrap state via unique temp file + rename.
 * @param {string} workspaceRoot
 * @param {Record<string, any>} state
 */
export function writeBootstrapState(workspaceRoot, state) {
  const file = stateFilePath(workspaceRoot);
  mkdirSync(dirname(file), { recursive: true });
  const next = { ...state, updatedAt: new Date().toISOString() };
  const tmp = `${file}.${process.pid}.${randomUUID()}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  renameSync(tmp, file);
  return next;
}

/**
 * Merge a checkpoint decision or phase completion into persisted state.
 * @param {string} workspaceRoot
 * @param {{ phase?: number, key?: string, value?: any, liveMode?: string, handoffState?: any }} patch
 */
export function updateBootstrapState(workspaceRoot, patch) {
  const current = readBootstrapState(workspaceRoot) ?? createInitialState(workspaceRoot);
  const completed = new Set(current.completedPhases ?? []);

  if (patch.phase !== undefined) {
    if (typeof patch.phase !== "number" || !Number.isFinite(patch.phase) || !VALID_PHASES.includes(patch.phase)) {
      throw new Error(`Invalid phase "${patch.phase}". Expected one of: ${VALID_PHASES.join(", ")}`);
    }
    completed.add(patch.phase);
  }

  const next = {
    ...current,
    completedPhases: [...completed].sort((a, b) => a - b),
  };

  if (patch.key !== undefined) {
    if (!["confirm1", "confirm2", "confirm3"].includes(patch.key)) {
      throw new Error(`Unsupported checkpoint key "${patch.key}"`);
    }
    if (patch.value === undefined) {
      throw new Error(`Missing --json value for checkpoint key "${patch.key}"`);
    }
    next[patch.key] = patch.value;
  }
  if (patch.liveMode !== undefined) next.liveMode = patch.liveMode;
  if (patch.handoffState !== undefined) next.handoffState = patch.handoffState;

  return writeBootstrapState(workspaceRoot, next);
}

/**
 * Compute next phase to resume based on completed phases.
 * @param {Record<string, any> | null} state
 */
export function nextResumePhase(state) {
  if (!state) return 0;
  const done = new Set(state.completedPhases ?? []);
  for (const p of VALID_PHASES) {
    if (!done.has(p)) return p;
  }
  return "DONE";
}

function parseFlag(args, flag) {
  const idx = args.indexOf(flag);
  if (idx === -1) return { present: false, value: undefined };
  const next = args[idx + 1];
  return { present: true, value: next !== undefined && !next.startsWith("--") ? next : undefined };
}

function parseJsonFlag(name, raw) {
  if (!raw || !raw.trim()) throw new Error(`Flag ${name} requires a non-empty JSON string`);
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid JSON for ${name}: ${err.message}`);
  }
}

function runCli() {
  const [cmd, ...rest] = process.argv.slice(2);
  const ws = parseFlag(rest, "--workspace").value;
  if (!cmd || !ws) {
    throw new Error(
      "Usage: node state-machine.mjs <status|init|save> --workspace <W> [--phase N] [--key confirm1|2|3 --json '<obj>'] [--handoff '<obj>'] [--live-mode <mode>]",
    );
  }
  if (cmd === "status") {
    const state = readBootstrapState(ws);
    console.log(JSON.stringify({ exists: state !== null, nextPhase: nextResumePhase(state), state }, null, 2));
    return;
  }
  if (cmd === "init") {
    const state = writeBootstrapState(ws, readBootstrapState(ws) ?? createInitialState(ws));
    console.log(JSON.stringify({ initialized: true, state }, null, 2));
    return;
  }
  if (cmd === "save") {
    const phaseFlag = parseFlag(rest, "--phase");
    let phase;
    if (phaseFlag.present) {
      if (!phaseFlag.value || !/^\d+(?:\.\d+)?$/.test(phaseFlag.value.trim())) {
        throw new Error(`Invalid --phase value "${phaseFlag.value ?? ""}"`);
      }
      phase = Number(phaseFlag.value);
    }
    const keyFlag = parseFlag(rest, "--key");
    const jsonFlag = parseFlag(rest, "--json");
    const liveFlag = parseFlag(rest, "--live-mode");
    const handoffFlag = parseFlag(rest, "--handoff");

    let liveMode;
    if (liveFlag.present) {
      if (!liveFlag.value || !liveFlag.value.trim()) throw new Error("Flag --live-mode requires a non-empty value");
      liveMode = liveFlag.value.trim();
    }

    const state = updateBootstrapState(ws, {
      phase,
      key: keyFlag.present ? String(keyFlag.value ?? "") : undefined,
      value: jsonFlag.present ? parseJsonFlag("--json", jsonFlag.value) : undefined,
      liveMode,
      handoffState: handoffFlag.present ? parseJsonFlag("--handoff", handoffFlag.value) : undefined,
    });
    console.log(JSON.stringify({ saved: true, nextPhase: nextResumePhase(state), state }, null, 2));
    return;
  }
  throw new Error(`Unknown command: ${cmd}`);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  try {
    runCli();
  } catch (err) {
    console.error(`state-machine: FAIL: ${err.message}`);
    process.exit(1);
  }
}
