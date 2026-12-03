#!/usr/bin/env node
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { isDirectRun, isRegularFile, parseFrontmatter, readJson, readText, repoRootFrom } from "./lib/fs-utils.mjs";
import { VALID_TIERS } from "./qa/ledger.mjs";
import { CORE_CI_RUNNERS } from "./qa/runners-ci.mjs";
import { CONTRACT_CI_RUNNERS } from "./qa/runners-contracts.mjs";
import { EXTENDED_RUNNERS } from "./qa/runners-extended.mjs";

const ALL_RUNNER_KEYS = new Set([...Object.keys(CORE_CI_RUNNERS), ...Object.keys(CONTRACT_CI_RUNNERS), ...Object.keys(EXTENDED_RUNNERS)]);
const CI_RUNNER_KEYS = new Set([...Object.keys(CORE_CI_RUNNERS), ...Object.keys(CONTRACT_CI_RUNNERS)]);

function diffArrays(expected, actual, label, errors) {
  const expSet = new Set(expected);
  const actSet = new Set(actual);
  for (const x of actual) {
    if (!expSet.has(x)) errors.push(`Untracked ${label} missing from qa/verification-catalog.json: ${x}`);
  }
  for (const x of expected) {
    if (!actSet.has(x)) errors.push(`Stale ${label} in qa/verification-catalog.json not found on disk: ${x}`);
  }
}

/**
 * Audit QA convergence SOT, Runbook, SSOT catalog zero-drift parity, and site Strict CSP.
 * @param {string} rootDir
 * @returns {{ ok: boolean, itemCount: number, errors: string[] }}
 */
export function checkQaGovernance(rootDir) {
  const errors = [];
  for (const rel of [".spec/sot/verification-convergence-governance.sot.md", ".spec/runbook/iterative-qa-convergence.runbook.md"]) {
    const abs = join(rootDir, rel);
    if (!isRegularFile(abs)) errors.push(`Missing QA governance spec file: ${rel}`);
    else if (parseFrontmatter(readText(abs))?.data?.status !== "active") {
      errors.push(`QA governance spec must have status: active (${rel})`);
    }
  }

  const catalogPath = join(rootDir, "qa", "verification-catalog.json");
  if (!isRegularFile(catalogPath)) return { ok: false, itemCount: 0, errors: [...errors, "Missing qa/verification-catalog.json"] };

  let catalog;
  try {
    catalog = readJson(catalogPath);
  } catch (err) {
    return { ok: false, itemCount: 0, errors: [...errors, `Invalid JSON in qa/verification-catalog.json: ${err.message}`] };
  }
  if (catalog?.schemaVersion !== 1 || !Array.isArray(catalog.items) || catalog.items.length < 39) {
    errors.push("qa/verification-catalog.json requires schemaVersion: 1 and >=39 catalog items");
  }

  const seenIds = new Set();
  const seenMatrices = new Set();
  for (const item of catalog.items ?? []) {
    if (!item?.id || seenIds.has(item.id)) errors.push(`Duplicate or missing catalog item id: ${item?.id}`);
    seenIds.add(item?.id);
    seenMatrices.add(Number(item?.matrix));
    if (!VALID_TIERS.has(item?.tier)) errors.push(`Invalid tier "${item?.tier}" for ${item?.id}`);
    if (!ALL_RUNNER_KEYS.has(item?.runner)) errors.push(`Unknown runner "${item?.runner}" for ${item?.id}`);
    if (item?.tier === "ci" && !CI_RUNNER_KEYS.has(item?.runner)) {
      errors.push(`CI-tier item "${item?.id}" cannot use non-CI runner "${item?.runner}"`);
    }
  }
  for (let m = 1; m <= 8; m++) {
    if (!seenMatrices.has(m)) errors.push(`qa/verification-catalog.json missing Matrix ${m}`);
  }

  const tracked = catalog.trackedArtifacts ?? {};
  const listDir = (relDir, filter) => (existsSync(join(rootDir, relDir))
    ? readdirSync(join(rootDir, relDir), { withFileTypes: true }).filter(filter).map((d) => d.name).sort()
    : []);

  diffArrays(tracked.contracts ?? [], listDir("skills/blog-autopilot-builder/references/contracts", (d) => d.isFile() && d.name.endsWith(".md")), "contract", errors);
  diffArrays(tracked.schemas ?? [], listDir("skills/blog-autopilot-builder/references/schemas", (d) => d.isFile() && d.name.endsWith(".schema.json")), "schema", errors);
  diffArrays(tracked.evals ?? [], listDir("evals", (d) => d.isDirectory()), "eval", errors);
  diffArrays(tracked.workflows ?? [], listDir(".github/workflows", (d) => d.isFile() && d.name.endsWith(".yml")), "workflow", errors);
  diffArrays(tracked.coreScripts ?? [], listDir("skills/blog-autopilot-builder/scripts", (d) => d.isFile() && d.name.endsWith(".mjs")), "coreScript", errors);

  const siteIndex = join(rootDir, "site", "index.html");
  if (!isRegularFile(siteIndex)) {
    errors.push("Missing site/index.html");
  } else {
    const html = readText(siteIndex);
    if (!/<meta\s+http-equiv="Content-Security-Policy"[^>]*default-src\s+'self'/i.test(html)) {
      errors.push("site/index.html missing Strict Content-Security-Policy <meta> with default-src 'self'");
    }
    if (/\bstyle\s*=|\son[a-z]+\s*=/i.test(html)) {
      errors.push("site/index.html violates Strict CSP (inline style= or on* handler)");
    }
  }

  return { ok: errors.length === 0, itemCount: (catalog.items ?? []).length, errors };
}

if (isDirectRun(import.meta.url)) {
  if (process.argv.length > 2) {
    console.error("check-qa-governance: FAIL: unexpected arguments");
    process.exit(1);
  }
  const result = checkQaGovernance(repoRootFrom(import.meta.url, 1));
  if (!result.ok) {
    for (const err of result.errors) console.error(`check-qa-governance: FAIL: ${err}`);
    process.exit(1);
  }
  console.log(`check-qa-governance: PASS (${result.itemCount} catalog items, 0 drift, Strict CSP verified)`);
}
