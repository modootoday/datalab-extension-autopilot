#!/usr/bin/env node
import { appendFileSync, writeFileSync } from "node:fs";
import { isDirectRun, repoRootFrom } from "./lib/fs-utils.mjs";
import {
  cleanupRunDir,
  createEphemeralRun,
  formatMarkdownSummary,
  loadVerificationCatalog,
  persistLedger,
  recordReceipt,
  summarizeConvergence,
} from "./qa/ledger.mjs";
import { CORE_CI_RUNNERS } from "./qa/runners-ci.mjs";
import { CONTRACT_CI_RUNNERS } from "./qa/runners-contracts.mjs";
import { EXTENDED_RUNNERS } from "./qa/runners-extended.mjs";

const ALL_RUNNERS = { ...CORE_CI_RUNNERS, ...CONTRACT_CI_RUNNERS, ...EXTENDED_RUNNERS };

/**
 * Execute iterative QA convergence suite across the selected profile inside an isolated tempdir.
 * @param {string} rootDir
 * @param {{ profile?: "ci" | "local-full" | "live-connected", strict?: boolean, allowLiveWhale?: boolean }} [opts]
 */
export async function runQaConvergence(rootDir, opts = {}) {
  const profile = opts.profile ?? "ci";
  const catalog = loadVerificationCatalog(rootDir);
  const { runDir, ledgerPath, ledger } = createEphemeralRun(catalog, profile);
  try {
    const cache = new Map();
    for (const item of ledger.items) {
      if (!item.inScope) continue;
      const fn = ALL_RUNNERS[item.runner];
      if (!fn) {
        recordReceipt(ledger, { id: item.id, status: "FAILED", pass: false, command: item.runner, observedOutput: `Unknown runner "${item.runner}"` });
        continue;
      }
      if (!cache.has(item.runner)) {
        try {
          cache.set(item.runner, await fn(rootDir, runDir, opts));
        } catch (err) {
          cache.set(item.runner, { status: "FAILED", pass: false, command: item.runner, observedOutput: err.message });
        }
      }
      const res = cache.get(item.runner);
      recordReceipt(ledger, { id: item.id, status: res.status, pass: res.pass, command: res.command, observedOutput: res.observedOutput });
    }
    persistLedger(ledgerPath, ledger);
    const summary = summarizeConvergence(ledger, { strict: opts.strict });
    return { ...summary, items: ledger.items };
  } finally {
    var cleanedUp = cleanupRunDir(runDir);
    if (!cleanedUp) throw new Error(`Failed to clean ephemeral QA dir: ${runDir}`);
  }
}

function parseCliArgs(argv) {
  const opts = {
    profile: "ci",
    strict: false,
    json: false,
    allowLiveWhale: false,
    reportOut: null,
    githubSummary: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith("--profile=")) opts.profile = a.slice("--profile=".length);
    else if (a === "--profile" && argv[i + 1]) opts.profile = argv[++i];
    else if (a === "--strict") opts.strict = true;
    else if (a === "--json") opts.json = true;
    else if (a === "--allow-live-whale") opts.allowLiveWhale = true;
    else if (a === "--report-out" && argv[i + 1]) opts.reportOut = argv[++i];
    else if (a === "--github-summary") opts.githubSummary = true;
    else throw new Error(`Unknown or incomplete flag "${a}"`);
  }
  return opts;
}

if (isDirectRun(import.meta.url)) {
  try {
    const opts = parseCliArgs(process.argv.slice(2));
    const rootDir = repoRootFrom(import.meta.url, 1);
    const result = await runQaConvergence(rootDir, opts);
    const report = { ...result, cleanedUp: true };
    if (opts.reportOut) writeFileSync(opts.reportOut, `${JSON.stringify(report, null, 2)}\n`, "utf8");
    if (opts.githubSummary && process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${formatMarkdownSummary(report)}\n`, "utf8");
    }
    if (opts.json) {
      console.log(JSON.stringify({ ...report, items: undefined }));
    } else {
      console.log(
        `qa-converge (${result.profile}): ${result.converged ? "CONVERGED" : "INCOMPLETE"} — ${result.verified}/${result.inScope} verified, ${result.skipped} skipped, ${result.failed} failed, ${result.unverified} unverified`,
      );
    }
    if (!result.converged) process.exit(1);
  } catch (err) {
    console.error(`qa-converge: FAIL: ${err.message}`);
    process.exit(1);
  }
}
