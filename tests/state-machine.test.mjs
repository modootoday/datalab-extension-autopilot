import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { repoRootFrom } from "../scripts/lib/fs-utils.mjs";
import {
  createInitialState,
  nextResumePhase,
  readBootstrapState,
  stateFilePath,
  updateBootstrapState,
  writeBootstrapState,
} from "../skills/blog-autopilot-builder/scripts/state-machine.mjs";

const CLI = join(repoRootFrom(import.meta.url, 1), "skills/blog-autopilot-builder/scripts/state-machine.mjs");

describe("state-machine bootstrap-state.json persistence", () => {
  it("persists checkpoints atomically, supports --flag=val, and tolerates UTF-8 BOM", () => {
    const ws = mkdtempSync(join(tmpdir(), "autopilot-state-"));
    try {
      assert.equal(readBootstrapState(ws), null);
      assert.equal(nextResumePhase(null), 0);

      writeBootstrapState(ws, createInitialState(ws));
      updateBootstrapState(ws, {
        phase: 0,
        key: "confirm1",
        value: { backend: "local-office" },
        liveMode: "LOCAL_OFFICE_FALLBACK_READY",
      });

      const eqSave = spawnSync(
        process.execPath,
        [CLI, "save", `--workspace=${ws}`, "--phase=1", "--key=confirm2", '--json={"schedule":"PAUSED"}'],
        { encoding: "utf8" },
      );
      assert.equal(eqSave.status, 0, eqSave.stderr);
      const parsedOut = JSON.parse(eqSave.stdout);
      assert.deepEqual(parsedOut.state.completedPhases, [0, 1]);
      assert.equal(parsedOut.state.confirm2.schedule, "PAUSED");
      assert.equal(parsedOut.nextPhase, 2);

      // Simulate Windows PowerShell UTF-8 BOM on persisted state
      const raw = JSON.stringify(parsedOut.state, null, 2);
      writeFileSync(stateFilePath(ws), `\uFEFF${raw}`, "utf8");
      const bomLoaded = readBootstrapState(ws);
      assert.deepEqual(bomLoaded.completedPhases, [0, 1]);
    } finally {
      rmSync(ws, { recursive: true, force: true });
    }
  });

  it("rejects unknown flags, orphan --json, non-object checkpoints, whitespace workspace, and bad completedPhases", () => {
    const ws = mkdtempSync(join(tmpdir(), "autopilot-state-err-"));
    try {
      assert.throws(() => updateBootstrapState(ws, { phase: 99 }), /Invalid phase/);
      assert.throws(() => updateBootstrapState(ws, { key: "", value: {} }), /Unsupported checkpoint key/);
      assert.throws(() => updateBootstrapState(ws, { key: "confirm1", value: undefined }), /Missing --json value/);
      assert.throws(() => updateBootstrapState(ws, { key: "confirm1", value: null }), /must be a JSON object/);

      const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });

      assert.equal(run("init", "--workspace", "   ").status, 1);
      assert.equal(run("init", "--workspace", "--phase", "0").status, 1);
      assert.equal(run("save", "--workspace", ws).status, 1);
      assert.equal(run("save", "--workspace", ws, "--phase", "").status, 1);
      assert.equal(run("save", "--workspace", ws, "--key", "").status, 1);
      assert.equal(run("save", "--workspace", ws, "--unknown", "1").status, 1);
      assert.equal(run("save", "--workspace", ws, "--json", '{"orphan":true}').status, 1);
      assert.equal(run("save", "--workspace", ws, "--key", "confirm2", "--json", "null").status, 1);
      assert.equal(run("save", "--workspace", ws, "--key", "confirm2", "--json", "[1,2]").status, 1);

      writeBootstrapState(ws, createInitialState(ws));
      writeFileSync(stateFilePath(ws), JSON.stringify({ completedPhases: [0, "bad", 99, null] }), "utf8");
      const badEntries = run("status", "--workspace", ws);
      assert.equal(badEntries.status, 1);
      assert.match(badEntries.stderr, /invalid completedPhases entry/);

      writeFileSync(stateFilePath(ws), JSON.stringify({ completedPhases: "corrupt" }), "utf8");
      assert.equal(run("status", "--workspace", ws).status, 1);

      writeFileSync(stateFilePath(ws), "{}", "utf8");
      const emptyObj = run("init", "--workspace", ws);
      assert.equal(emptyObj.status, 1);
      assert.match(emptyObj.stderr, /Corrupt bootstrap-state\.json/);

      writeFileSync(
        stateFilePath(ws),
        JSON.stringify({ ...createInitialState(ws), completedPhases: [0], confirm1: "not-an-object" }),
        "utf8",
      );
      const badConfirm = run("status", "--workspace", ws);
      assert.equal(badConfirm.status, 1);
      assert.match(badConfirm.stderr, /confirm1 must be null or a JSON object/);

      writeFileSync(stateFilePath(ws), "{corrupt", "utf8");
      assert.equal(run("status", "--workspace", ws).status, 1);
    } finally {
      rmSync(ws, { recursive: true, force: true });
    }
  });
});
