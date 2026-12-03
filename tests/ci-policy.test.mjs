import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkCiPolicy } from "../scripts/check-ci-policy.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function makeSandboxRepo(t) {
  const dir = mkdtempSync(join(tmpdir(), "ci-policy-test-"));
  t.after(() => {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
    assert.equal(existsSync(dir), false);
  });
  cpSync(join(ROOT, "qa"), join(dir, "qa"), { recursive: true });
  cpSync(join(ROOT, ".github"), join(dir, ".github"), { recursive: true });
  cpSync(join(ROOT, "package.json"), join(dir, "package.json"));
  return dir;
}

test("checkCiPolicy passes cleanly on live repository", () => {
  const res = checkCiPolicy(ROOT);
  assert.equal(res.ok, true, `Unexpected CI policy errors: ${res.errors.join("; ")}`);
  assert.ok(res.workflowCount >= 5);
});

test("checkCiPolicy rejects mutable tag pin instead of 40-hex commit SHA", (t) => {
  const dir = makeSandboxRepo(t);
  const ciPath = join(dir, ".github/workflows/pages.yml");
  const patched = readFileSync(ciPath, "utf8").replace(/@[0-9a-f]{40}/, "@v4");
  writeFileSync(ciPath, patched, "utf8");
  const res = checkCiPolicy(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("40-hex commit SHA")));
});

test("checkCiPolicy rejects top-level contents: write permission", (t) => {
  const dir = makeSandboxRepo(t);
  const auditPath = join(dir, ".github/workflows/governance-audit.yml");
  const patched = readFileSync(auditPath, "utf8").replace("contents: read", "contents: write");
  writeFileSync(auditPath, patched, "utf8");
  const res = checkCiPolicy(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("contents: write")));
});

test("checkCiPolicy rejects pull_request_target trigger", (t) => {
  const dir = makeSandboxRepo(t);
  const ciPath = join(dir, ".github/workflows/ci.yml");
  const patched = readFileSync(ciPath, "utf8").replace("pull_request:", "pull_request_target:");
  writeFileSync(ciPath, patched, "utf8");
  const res = checkCiPolicy(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("pull_request_target")));
});

test("checkCiPolicy rejects checkout without persist-credentials: false", (t) => {
  const dir = makeSandboxRepo(t);
  const reusePath = join(dir, ".github/workflows/ci-policy-reusable.yml");
  const patched = readFileSync(reusePath, "utf8").replace("          persist-credentials: false\n", "");
  writeFileSync(reusePath, patched, "utf8");
  const res = checkCiPolicy(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("persist-credentials: false")));
});

test("checkCiPolicy rejects ruleset missing required ci-policy-gate context", (t) => {
  const dir = makeSandboxRepo(t);
  const rsPath = join(dir, ".github/rulesets/main-ci-policy.json");
  const patched = readFileSync(rsPath, "utf8").replace("ci-policy-gate", "other-check");
  writeFileSync(rsPath, patched, "utf8");
  const res = checkCiPolicy(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("ci-policy-gate")));
});

test("checkCiPolicy rejects ci.yml missing aggregator ci-policy-gate job", (t) => {
  const dir = makeSandboxRepo(t);
  const ciPath = join(dir, ".github/workflows/ci.yml");
  const patched = readFileSync(ciPath, "utf8").replace("  ci-policy-gate:", "  wrong-gate:");
  writeFileSync(ciPath, patched, "utf8");
  const res = checkCiPolicy(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("aggregator job")));
});

test("checkCiPolicy rejects unapproved third-party action prefix", (t) => {
  const dir = makeSandboxRepo(t);
  const ciPath = join(dir, ".github/workflows/ci.yml");
  const patched = readFileSync(ciPath, "utf8").replace(
    "uses: ./.github/workflows/ci-policy-reusable.yml",
    "uses: thirdparty/action@0123456789abcdef0123456789abcdef01234567",
  );
  writeFileSync(ciPath, patched, "utf8");
  const res = checkCiPolicy(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("unapproved external action")));
});

test("checkCiPolicy rejects ruleset missing pull_request rule", (t) => {
  const dir = makeSandboxRepo(t);
  const rsPath = join(dir, ".github/rulesets/main-ci-policy.json");
  const rs = JSON.parse(readFileSync(rsPath, "utf8"));
  rs.rules = rs.rules.filter((r) => r.type !== "pull_request");
  writeFileSync(rsPath, `${JSON.stringify(rs, null, 2)}\n`, "utf8");
  const res = checkCiPolicy(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("pull_request rule")));
});

test("checkCiPolicy rejects pr-automerge.yml missing same-repo non-fork guard", (t) => {
  const dir = makeSandboxRepo(t);
  const wfPath = join(dir, ".github/workflows/pr-automerge.yml");
  const patched = readFileSync(wfPath, "utf8").replace(
    "github.event.pull_request.head.repo.full_name == github.repository &&",
    "true &&",
  );
  writeFileSync(wfPath, patched, "utf8");
  const res = checkCiPolicy(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("same-repo non-fork guard")));
});

test("checkCiPolicy rejects pr-automerge.yml missing --disable-auto disarm on hold", (t) => {
  const dir = makeSandboxRepo(t);
  const wfPath = join(dir, ".github/workflows/pr-automerge.yml");
  const patched = readFileSync(wfPath, "utf8").replace("--disable-auto", "--noop");
  writeFileSync(wfPath, patched, "utf8");
  const res = checkCiPolicy(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("--disable-auto")));
});

test("qa-converge --github-summary writes Markdown receipt cleanly", (t) => {
  const dir = makeSandboxRepo(t);
  const summaryPath = join(dir, "step-summary.md");
  const isolatedTmp = join(dir, "tmp");
  mkdirSync(isolatedTmp, { recursive: true });
  execFileSync(
    process.execPath,
    [join(ROOT, "scripts/qa-converge.mjs"), "--profile=ci", "--strict", "--github-summary"],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: summaryPath,
        TMPDIR: isolatedTmp,
        TEMP: isolatedTmp,
        TMP: isolatedTmp,
      },
      encoding: "utf8",
    },
  );
  const md = readFileSync(summaryPath, "utf8");
  assert.match(md, /QA Convergence Receipt \(`ci`\) — CONVERGED/);
  assert.match(md, /\| ID \| Matrix \| Tier \| Status \|/);
});
