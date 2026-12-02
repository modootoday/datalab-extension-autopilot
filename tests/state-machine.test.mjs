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
  it("persists checkpoints atomically and advances nextResumePhase cleanly", () => {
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
      updateBootstrapState(ws, { phase: 1 });
      updateBootstrapState(ws, { phase: 2, key: "confirm2", value: { schedule: "PAUSED" } });

      const loaded = readBootstrapState(ws);
      assert.deepEqual(loaded.completedPhases, [0, 1, 2]);
      assert.equal(loaded.confirm1.backend, "local-office");
      assert.equal(loaded.confirm2.schedule, "PAUSED");
      assert.equal(nextResumePhase(loaded), 3);
    } finally {
      rmSync(ws, { recursive: true, force: true });
    }
  });

  it("rejects empty --phase, empty --key, invalid JSON, and corrupt state files cleanly", () => {
    const ws = mkdtempSync(join(tmpdir(), "autopilot-state-err-"));
    try {
      assert.throws(() => updateBootstrapState(ws, { phase: 99 }), /Invalid phase/);
      assert.throws(() => updateBootstrapState(ws, { key: "", value: {} }), /Unsupported checkpoint key/);
      assert.throws(() => updateBootstrapState(ws, { key: "confirm1", value: undefined }), /Missing --json value/);

      const emptyPhase = spawnSync(process.execPath, [CLI, "save", "--workspace", ws, "--phase", ""], { encoding: "utf8" });
      assert.equal(emptyPhase.status, 1);
      assert.match(emptyPhase.stderr, /Invalid --phase/);

      const emptyKey = spawnSync(process.execPath, [CLI, "save", "--workspace", ws, "--key", ""], { encoding: "utf8" });
      assert.equal(emptyKey.status, 1);
      assert.match(emptyKey.stderr, /Unsupported checkpoint key/);

      const swallowed = spawnSync(process.execPath, [CLI, "init", "--workspace", "--phase", "0"], { encoding: "utf8" });
      assert.equal(swallowed.status, 1);

      writeBootstrapState(ws, createInitialState(ws));
      writeFileSync(stateFilePath(ws), JSON.stringify({ completedPhases: "corrupt" }), "utf8");
      const badArr = spawnSync(process.execPath, [CLI, "status", "--workspace", ws], { encoding: "utf8" });
      assert.equal(badArr.status, 1);
      assert.match(badArr.stderr, /completedPhases must be an array/);

      writeFileSync(stateFilePath(ws), "{corrupt", "utf8");
      const corrupt = spawnSync(process.execPath, [CLI, "status", "--workspace", ws], { encoding: "utf8" });
      assert.equal(corrupt.status, 1);
      assert.match(corrupt.stderr, /Corrupt bootstrap-state\.json/);
    } finally {
      rmSync(ws, { recursive: true, force: true });
    }
  });
});
