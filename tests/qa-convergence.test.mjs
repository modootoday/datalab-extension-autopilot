import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkQaGovernance } from "../scripts/check-qa-governance.mjs";
import { repoRootFrom } from "../scripts/lib/fs-utils.mjs";
import { assertQaDraftTitle, summarizeConvergence } from "../scripts/qa/ledger.mjs";

const ROOT = repoRootFrom(import.meta.url, 1);

describe("QA convergence governance and runner", () => {
  it("verifies zero-drift catalog and Strict CSP on live repo", () => {
    const res = checkQaGovernance(ROOT);
    assert.equal(res.ok, true, res.errors.join("; "));
    assert.equal(res.itemCount >= 39, true);
  });

  it("detects untracked evals, schemas, contracts, and stripped site CSP", () => {
    const tmp = mkdtempSync(join(tmpdir(), "autopilot-qa-gov-"));
    try {
      for (const rel of [".spec", "qa", "skills", "evals", ".github", "site"]) {
        cpSync(join(ROOT, rel), join(tmp, rel), { recursive: true });
      }
      mkdirSync(join(tmp, "evals", "untracked-eval"), { recursive: true });
      writeFileSync(join(tmp, "skills", "blog-autopilot-builder", "references", "schemas", "extra.schema.json"), "{}\n");
      writeFileSync(join(tmp, "skills", "blog-autopilot-builder", "references", "contracts", "extra.md"), "# extra\n");
      writeFileSync(join(tmp, "site", "index.html"), "<html><body>no csp</body></html>\n");

      const res = checkQaGovernance(tmp);
      assert.equal(res.ok, false);
      assert.equal(res.errors.some((e) => e.includes("Untracked eval")), true);
      assert.equal(res.errors.some((e) => e.includes("Untracked schema")), true);
      assert.equal(res.errors.some((e) => e.includes("Untracked contract")), true);
      assert.equal(res.errors.some((e) => e.includes("Strict Content-Security-Policy")), true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("enforces Naver QA draft title guard and convergence math", () => {
    assert.equal(assertQaDraftTitle("[QA 테스트] 겨울 차"), true);
    assert.throws(() => assertQaDraftTitle("서울식물원 겨울 나들이"), /SAFETY_ABORT/);

    const sample = {
      profile: "local-full",
      items: [
        { inScope: true, status: "VERIFIED", pass: true },
        { inScope: true, status: "SKIPPED_ENV_UNAVAILABLE", pass: false },
      ],
    };
    assert.equal(summarizeConvergence(sample, { strict: false }).converged, true);
    assert.equal(summarizeConvergence(sample, { strict: true }).converged, false);
  });

  it("runs qa-converge.mjs --profile=ci --strict --json cleanly with zero tempdir remnants", () => {
    const before = new Set(readdirSync(tmpdir()).filter((n) => n.startsWith("autopilot-qa-")));
    const cli = join(ROOT, "scripts", "qa-converge.mjs");
    const run = spawnSync(process.execPath, [cli, "--profile=ci", "--strict", "--json"], { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    const parsed = JSON.parse(run.stdout);
    assert.equal(parsed.converged, true);
    assert.equal(parsed.failed, 0);
    assert.equal(parsed.unverified, 0);
    assert.equal(parsed.cleanedUp, true);
    const after = readdirSync(tmpdir()).filter((n) => n.startsWith("autopilot-qa-") && !before.has(n));
    assert.equal(after.length, 0);
  });
});
