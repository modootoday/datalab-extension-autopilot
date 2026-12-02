#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const STATE_REL_PATH = ".runtime/bootstrap-state.json";
export const VALID_PHASES = [0, 1, 2, 3, 4, 5, 5.5, 6];
const CHECKPOINT_KEYS = new Set(["confirm1", "confirm2", "confirm3"]);
const SAVE_FLAGS = new Set(["--workspace", "--phase", "--key", "--json", "--live-mode", "--handoff"]);
const SIMPLE_FLAGS = new Set(["--workspace"]);

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isValidPhase = (p) => typeof p === "number" && Number.isFinite(p) && VALID_PHASES.includes(p);
const isNonEmptyStr = (v) => typeof v === "string" && v.trim().length > 0;
const stripBom = (s) => s.replace(/^\uFEFF/, "");

function assertWorkspace(workspaceRoot) {
  if (!isNonEmptyStr(workspaceRoot)) throw new Error("Flag --workspace requires a non-empty path");
  return resolve(workspaceRoot);
}

/**
 * Create a clean default bootstrap state structure.
 * @param {string} workspaceRoot
 */
export function createInitialState(workspaceRoot) {
  const root = assertWorkspace(workspaceRoot);
  return {
    schemaVersion: 1,
    workspaceRoot: root,
    pluginRoot: join(root, "plugins", "datalab-blog-autopilot"),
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
  return join(assertWorkspace(workspaceRoot), STATE_REL_PATH);
}

/**
 * Read persisted bootstrap state, returning null if absent.
 * Strips optional UTF-8 BOM and rejects corrupt JSON, missing schema fields, or invalid checkpoints.
 * @param {string} workspaceRoot
 */
export function readBootstrapState(workspaceRoot) {
  const file = stateFilePath(workspaceRoot);
  if (!existsSync(file)) return null;
  let parsed;
  try {
    parsed = JSON.parse(stripBom(readFileSync(file, "utf8")));
  } catch (err) {
    throw new Error(`Corrupt bootstrap-state.json at ${file}: ${err.message}`);
  }
  if (!isPlainObject(parsed)) throw new Error(`Corrupt bootstrap-state.json at ${file}: root must be a JSON object`);
  if (!Array.isArray(parsed.completedPhases)) {
    throw new Error(`Corrupt bootstrap-state.json at ${file}: completedPhases must be an array`);
  }
  for (const entry of parsed.completedPhases) {
    if (!isValidPhase(entry)) {
      throw new Error(`Corrupt bootstrap-state.json at ${file}: invalid completedPhases entry "${String(entry)}"`);
    }
  }
  if (parsed.schemaVersion !== 1 || !isNonEmptyStr(parsed.workspaceRoot) || !isNonEmptyStr(parsed.pluginRoot) || !isNonEmptyStr(parsed.liveMode)) {
    throw new Error(`Corrupt bootstrap-state.json at ${file}: missing required schema fields`);
  }
  for (const key of ["confirm1", "confirm2", "confirm3", "handoffState"]) {
    const val = parsed[key];
    if (val !== undefined && val !== null && !isPlainObject(val)) {
      throw new Error(`Corrupt bootstrap-state.json at ${file}: ${key} must be null or a JSON object`);
    }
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
    if (!isValidPhase(patch.phase)) {
      throw new Error(`Invalid phase "${patch.phase}". Expected one of: ${VALID_PHASES.join(", ")}`);
    }
    completed.add(patch.phase);
  }
  const next = { ...current, completedPhases: [...completed].sort((a, b) => a - b) };

  if (patch.key === undefined && patch.value !== undefined) throw new Error("Flag --json requires --key");
  if (patch.key !== undefined) {
    if (!CHECKPOINT_KEYS.has(patch.key)) throw new Error(`Unsupported checkpoint key "${patch.key}"`);
    if (patch.value === undefined) throw new Error(`Missing --json value for checkpoint key "${patch.key}"`);
    if (!isPlainObject(patch.value)) throw new Error(`Checkpoint "${patch.key}" value must be a JSON object`);
    next[patch.key] = patch.value;
  }
  if (patch.liveMode !== undefined) {
    if (!isNonEmptyStr(patch.liveMode)) throw new Error("Flag --live-mode requires a non-empty value");
    next.liveMode = patch.liveMode.trim();
  }
  if (patch.handoffState !== undefined) {
    if (!isPlainObject(patch.handoffState)) throw new Error("Flag --handoff value must be a JSON object");
    next.handoffState = patch.handoffState;
  }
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

function parseCliFlags(args, allowed) {
  const out = new Map();
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (!token.startsWith("--")) throw new Error(`Unexpected argument "${token}"`);
    const eq = token.indexOf("=");
    const flag = eq === -1 ? token : token.slice(0, eq);
    if (!allowed.has(flag)) throw new Error(`Unknown flag "${flag}"`);
    if (out.has(flag)) throw new Error(`Duplicate flag "${flag}"`);
    if (eq !== -1) {
      out.set(flag, token.slice(eq + 1));
    } else {
      const next = args[i + 1];
      if (next === undefined || next.startsWith("--")) throw new Error(`Flag ${flag} requires a value`);
      out.set(flag, next);
      i += 1;
    }
  }
  return out;
}

function parseJsonObjectFlag(name, raw) {
  if (!isNonEmptyStr(raw)) throw new Error(`Flag ${name} requires a non-empty JSON object`);
  let parsed;
  try {
    parsed = JSON.parse(stripBom(raw));
  } catch (err) {
    throw new Error(`Invalid JSON for ${name}: ${err.message}`);
  }
  if (!isPlainObject(parsed)) throw new Error(`Flag ${name} must be a JSON object`);
  return parsed;
}

function runCli() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || !["status", "init", "save"].includes(cmd)) {
    throw new Error(
      "Usage: node state-machine.mjs <status|init|save> --workspace <W> [--phase N] [--key confirm1|2|3 --json '<obj>'] [--handoff '<obj>'] [--live-mode <mode>]",
    );
  }
  const flags = parseCliFlags(rest, cmd === "save" ? SAVE_FLAGS : SIMPLE_FLAGS);
  const ws = flags.get("--workspace");
  assertWorkspace(ws);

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

  let phase;
  if (flags.has("--phase")) {
    const raw = flags.get("--phase") ?? "";
    if (!/^\d+(?:\.\d+)?$/.test(raw.trim())) throw new Error(`Invalid --phase value "${raw}"`);
    phase = Number(raw);
  }
  if (!flags.has("--phase") && !flags.has("--key") && !flags.has("--live-mode") && !flags.has("--handoff") && !flags.has("--json")) {
    throw new Error("save requires at least one of --phase, --key/--json, --live-mode, or --handoff");
  }
  const state = updateBootstrapState(ws, {
    phase,
    key: flags.has("--key") ? flags.get("--key") : undefined,
    value: flags.has("--json") ? parseJsonObjectFlag("--json", flags.get("--json")) : undefined,
    liveMode: flags.has("--live-mode") ? flags.get("--live-mode") : undefined,
    handoffState: flags.has("--handoff") ? parseJsonObjectFlag("--handoff", flags.get("--handoff")) : undefined,
  });
  console.log(JSON.stringify({ saved: true, nextPhase: nextResumePhase(state), state }, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  try {
    runCli();
  } catch (err) {
    console.error(`state-machine: FAIL: ${err.message}`);
    process.exit(1);
  }
}
