import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readJson, writeJson } from "../lib/fs-utils.mjs";

export const VALID_TIERS = new Set(["ci", "local-full", "live-connected"]);
export const PROFILE_INCLUDED_TIERS = {
  ci: new Set(["ci"]),
  "local-full": new Set(["ci", "local-full"]),
  "live-connected": new Set(["ci", "local-full", "live-connected"]),
};

/**
 * Load the canonical SSOT verification catalog from qa/verification-catalog.json.
 * @param {string} rootDir
 */
export function loadVerificationCatalog(rootDir) {
  return readJson(join(rootDir, "qa", "verification-catalog.json"));
}

/**
 * Initialize an isolated ephemeral QA workspace and receipt ledger inside os.tmpdir().
 * @param {Record<string, any>} catalog
 * @param {"ci" | "local-full" | "live-connected"} profile
 */
export function createEphemeralRun(catalog, profile = "ci") {
  const included = PROFILE_INCLUDED_TIERS[profile];
  if (!included) throw new Error(`Unsupported QA profile "${profile}"`);
  const runDir = mkdtempSync(join(tmpdir(), "autopilot-qa-"));
  const ledgerPath = join(runDir, "receipt-ledger.json");
  const ledger = {
    schemaVersion: 1,
    profile,
    createdAt: new Date().toISOString(),
    items: (catalog.items ?? []).map((item) => ({
      ...item,
      inScope: included.has(item.tier),
      status: included.has(item.tier) ? "UNVERIFIED" : "OUT_OF_PROFILE",
      pass: false,
      command: null,
      observedOutput: null,
      passNumber: 1,
    })),
  };
  writeJson(ledgerPath, ledger);
  return { runDir, ledgerPath, ledger };
}

/**
 * Record an observed execution result for one catalog entry.
 * @param {Record<string, any>} ledger
 * @param {{ id: string, status: "VERIFIED" | "FAILED" | "SKIPPED_ENV_UNAVAILABLE", pass: boolean, command: string, observedOutput: unknown, passNumber?: number }} entry
 */
export function recordReceipt(ledger, entry) {
  const target = ledger.items.find((it) => it.id === entry.id);
  if (!target) throw new Error(`Unknown catalog entry "${entry.id}"`);
  target.status = entry.status;
  target.pass = Boolean(entry.pass);
  target.command = entry.command;
  target.observedOutput = typeof entry.observedOutput === "string"
    ? entry.observedOutput
    : JSON.stringify(entry.observedOutput);
  target.passNumber = entry.passNumber ?? 1;
}

/**
 * Persist updated receipt ledger atomically inside ephemeral runDir.
 * @param {string} ledgerPath
 * @param {Record<string, any>} ledger
 */
export function persistLedger(ledgerPath, ledger) {
  writeJson(ledgerPath, ledger);
}

/**
 * Compute strict convergence metrics over in-scope ledger items.
 * @param {Record<string, any>} ledger
 * @param {{ strict?: boolean }} [opts]
 */
export function summarizeConvergence(ledger, opts = {}) {
  const scoped = (ledger.items ?? []).filter((it) => it.inScope);
  const verified = scoped.filter((it) => it.status === "VERIFIED" && it.pass).length;
  const failed = scoped.filter((it) => it.status === "FAILED" || (it.status === "VERIFIED" && !it.pass)).length;
  const skipped = scoped.filter((it) => it.status === "SKIPPED_ENV_UNAVAILABLE").length;
  const unverified = scoped.filter((it) => it.status === "UNVERIFIED").length;
  const strict = Boolean(opts.strict);
  const converged = failed === 0 && unverified === 0 && (!strict || skipped === 0);
  return {
    profile: ledger.profile,
    totalCatalog: (ledger.items ?? []).length,
    inScope: scoped.length,
    verified,
    failed,
    skipped,
    unverified,
    converged,
  };
}

/**
 * Enforce Naver account safety: live Whale writes require explicit "[QA 테스트]" draft title prefix.
 * @param {string} title
 */
export function assertQaDraftTitle(title) {
  if (typeof title !== "string" || !title.startsWith("[QA 테스트]")) {
    throw new Error(`SAFETY_ABORT: live Naver Whale write requires "[QA 테스트]" title prefix (got "${String(title ?? "")}")`);
  }
  return true;
}

/**
 * Delete ephemeral QA temp directory cleanly in finally.
 * @param {string} runDir
 * @returns {boolean}
 */
export function cleanupRunDir(runDir) {
  rmSync(runDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
  return !existsSync(runDir);
}

/**
 * Render a Markdown QA convergence receipt suitable for GITHUB_STEP_SUMMARY.
 * @param {object} result
 * @returns {string}
 */
export function formatMarkdownSummary(result) {
  const status = result.converged ? "CONVERGED" : "INCOMPLETE";
  const rows = (result.items ?? []).slice(0, 60).map(
    (item) => `| \`${item.id}\` | ${item.matrix ?? "-"} | \`${item.tier}\` | \`${item.status}\` |`,
  );
  return [
    `### QA Convergence Receipt (\`${result.profile}\`) — ${status}`,
    "",
    `- In Scope: **${result.inScope}** / Catalog Total: **${result.totalCatalog}**`,
    `- Verified: **${result.verified}** | Skipped: **${result.skipped}** | Failed: **${result.failed}** | Unverified: **${result.unverified}**`,
    `- Platform: \`${process.platform}\` | Node: \`${process.version}\``,
    "",
    "| ID | Matrix | Tier | Status |",
    "| :--- | :--- | :--- | :--- |",
    ...rows,
    "",
  ].join("\n");
}

