#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import {
  byteSize,
  countLines,
  findSymlinks,
  isDirectRun,
  isKnownTextPath,
  isRegularFile,
  parseFrontmatter,
  readJson,
  readText,
  repoRootFrom,
  walkFiles,
} from "./lib/fs-utils.mjs";

export const MAX_AGENTS_MD_BYTES = 6000;
export const MAX_CLAUDE_MD_BYTES = 1000;
export const MAX_MODULE_LINES = 250;

const REQUIRED_GOVERNANCE_FILES = [
  "AGENTS.md",
  "CLAUDE.md",
  "GEMINI.md",
  "README.md",
  "CODE_OF_CONDUCT.md",
  "CONTRIBUTING.md",
  "SECURITY.md",
  "CHANGELOG.md",
  "LICENSE",
  "spec.toml",
  ".github/CODEOWNERS",
  ".github/PULL_REQUEST_TEMPLATE.md",
  ".github/rulesets/main-ci-policy.json",
  ".github/workflows/ci-policy-reusable.yml",
  ".github/workflows/ci.yml",
  ".github/workflows/release.yml",
  ".github/workflows/governance-audit.yml",
  ".github/workflows/pr-automerge.yml",
  "qa/verification-catalog.json",
  "qa/ci-policy.json",
  ".spec/sot/architecture-governance.sot.md",
  ".spec/sot/agent-governance.sot.md",
  ".spec/sot/human-governance.sot.md",
  ".spec/sot/persona-journey-governance.sot.md",
  ".spec/sot/convention-governance.sot.md",
  ".spec/sot/builder-distribution.sot.md",
  ".spec/sot/verification-convergence-governance.sot.md",
  ".spec/runbook/release-and-governance.runbook.md",
  ".spec/runbook/iterative-qa-convergence.runbook.md",
];

// Built dynamically so this checker can scan itself without false positives.
const SECRET_AND_LEAK_PATTERNS = [
  { name: "GitHub PAT", re: new RegExp("\\bgh[pousr]_[A-Za-z0-9]{20,}\\b") },
  { name: "AWS Access Key", re: new RegExp("\\bAKIA[0-9A-Z]{16}\\b") },
  { name: "OpenAI Secret Key", re: new RegExp("\\bsk-[A-Za-z0-9_-]{24,}\\b") },
  { name: "Private Key PEM", re: new RegExp("-----BEGIN [A-Z ]*PRIVATE KEY-----") },
  { name: "Internal workspace leak", re: new RegExp(`\\b${"min"}${"ago"}(?:-bot|_)\\b`, "i") },
  { name: "Disallowed external skill reference", re: new RegExp(`\\b${"datalab"}-${"harness"}\\b`, "i") },
];

const CRLF_ALLOWED_EXTS = [".ps1"];

/**
 * Audit 5-pillar governance invariants across the repository.
 * @param {string} rootDir
 * @returns {{ ok: boolean, checkedModules: number, scannedFiles: number, errors: string[] }}
 */
export function checkGovernance(rootDir) {
  const errors = [];

  for (const rel of REQUIRED_GOVERNANCE_FILES) {
    if (!isRegularFile(join(rootDir, rel))) errors.push(`missing required governance file: ${rel}`);
  }
  for (const link of findSymlinks(rootDir)) {
    errors.push(`unexpected symlink in repository: ${link}`);
  }

  checkRootPackage(rootDir, errors);
  checkInstructionBudgets(rootDir, errors);
  checkAdrsAndEvals(rootDir, errors);
  const checkedModules = checkModuleLineBudgets(rootDir, errors);
  const scannedFiles = scanFilesAndLineEndings(rootDir, errors);

  return { ok: errors.length === 0, checkedModules, scannedFiles, errors };
}

function checkRootPackage(rootDir, errors) {
  const pkgPath = join(rootDir, "package.json");
  if (!isRegularFile(pkgPath)) return;
  let pkg;
  try {
    pkg = readJson(pkgPath);
  } catch (err) {
    errors.push(`invalid JSON in package.json: ${err.message}`);
    return;
  }
  if (pkg === null || typeof pkg !== "object" || Array.isArray(pkg)) {
    errors.push("package.json must contain a JSON object");
    return;
  }
  const deps = Object.keys(pkg.dependencies ?? {});
  if (deps.length > 0) errors.push(`package.json must have 0 runtime dependencies (found: ${deps.join(", ")})`);
  if (pkg.type !== "module") errors.push('package.json must set "type": "module"');
}

function checkInstructionBudgets(rootDir, errors) {
  const agentsPath = join(rootDir, "AGENTS.md");
  if (isRegularFile(agentsPath)) {
    const bytes = byteSize(agentsPath);
    if (bytes > MAX_AGENTS_MD_BYTES) errors.push(`AGENTS.md is ${bytes} bytes (max ${MAX_AGENTS_MD_BYTES})`);
    const agentsText = readText(agentsPath).replace(/^\uFEFF/, "");
    if (/^---[ \t]*\n/.test(agentsText)) {
      errors.push("AGENTS.md must be plain markdown without YAML frontmatter");
    }
    if (!agentsText.includes("ci-policy-gate") || !agentsText.includes("pr-automerge.yml")) {
      errors.push("AGENTS.md must document PR-only CI policy (ci-policy-gate and pr-automerge.yml)");
    }
  }
  for (const thinFile of ["CLAUDE.md", "GEMINI.md"]) {
    const thinPath = join(rootDir, thinFile);
    if (isRegularFile(thinPath)) {
      const bytes = byteSize(thinPath);
      if (bytes > MAX_CLAUDE_MD_BYTES) errors.push(`${thinFile} is ${bytes} bytes (max ${MAX_CLAUDE_MD_BYTES}; keep thin pointer)`);
      if (!readText(thinPath).replace(/^\uFEFF/, "").startsWith("@AGENTS.md")) {
        errors.push(`${thinFile} must begin with @AGENTS.md pointer`);
      }
    }
  }
}

function checkAdrsAndEvals(rootDir, errors) {
  const adrDir = join(rootDir, ".spec", "adr");
  const adrEntries = existsSync(adrDir) ? readdirSync(adrDir, { withFileTypes: true }).filter((d) => d.name.endsWith(".adr.md")) : [];
  let activeCount = 0;
  for (const entry of adrEntries) {
    if (!entry.isFile()) {
      errors.push(`non-file ADR entry forbidden: .spec/adr/${entry.name}`);
      continue;
    }
    if (parseFrontmatter(readText(join(adrDir, entry.name)))?.data?.status === "active") activeCount += 1;
  }
  if (activeCount < 1) errors.push("expected at least 1 active ADR under .spec/adr/*.adr.md");

  const evalsDir = join(rootDir, "evals");
  const cases = existsSync(evalsDir)
    ? readdirSync(evalsDir, { withFileTypes: true })
        .filter((d) => {
          const p = join(evalsDir, d.name, "prompt.md");
          return d.isDirectory() && isRegularFile(p) && readText(p).trim().length >= 20;
        })
        .map((d) => d.name)
    : [];
  const neg = cases.filter((c) => c.startsWith("negative-"));
  const pos = cases.filter((c) => !c.startsWith("negative-"));
  if (pos.length < 3 || neg.length < 1) {
    errors.push(`evals/ requires >=3 positive and >=1 negative cases (found ${pos.length} pos, ${neg.length} neg)`);
  }
}

function checkModuleLineBudgets(rootDir, errors) {
  const modules = walkFiles(rootDir, (abs) => abs.endsWith(".mjs") || abs.endsWith(".js"));
  for (const mod of modules) {
    const lines = countLines(mod);
    if (lines > MAX_MODULE_LINES) {
      const rel = relative(rootDir, mod).replace(/\\/g, "/");
      errors.push(`SRP line cap exceeded: ${rel} has ${lines} lines (max ${MAX_MODULE_LINES})`);
    }
  }
  return modules.length;
}

function scanFilesAndLineEndings(rootDir, errors) {
  const files = walkFiles(rootDir);
  let scanned = 0;
  for (const file of files) {
    const rel = relative(rootDir, file).replace(/\\/g, "/");
    const rawBuf = readFileSync(file);
    const hasNul = rawBuf.includes(0x00);
    const knownText = isKnownTextPath(rel);
    if (hasNul && !knownText) continue;
    scanned += 1;
    if (hasNul && knownText) {
      errors.push(`NUL byte forbidden in text file ${rel}`);
    }
    if (rawBuf.length >= 3 && rawBuf[0] === 0xef && rawBuf[1] === 0xbb && rawBuf[2] === 0xbf) {
      errors.push(`UTF-8 BOM forbidden in ${rel}`);
    }
    if (!CRLF_ALLOWED_EXTS.some((ext) => file.endsWith(ext)) && rawBuf.includes(0x0d)) {
      errors.push(`CRLF line ending forbidden in ${rel} (use LF)`);
    }
    const content = rawBuf.toString("utf8");
    for (const pat of SECRET_AND_LEAK_PATTERNS) {
      if (pat.re.test(content)) errors.push(`potential ${pat.name} detected in ${rel}`);
    }
  }
  return scanned;
}

if (isDirectRun(import.meta.url)) {
  if (process.argv.length > 2) {
    console.error("check-governance: FAIL: unexpected arguments (usage: node scripts/check-governance.mjs)");
    process.exit(1);
  }
  const rootDir = repoRootFrom(import.meta.url, 1);
  const result = checkGovernance(rootDir);
  if (!result.ok) {
    for (const err of result.errors) console.error(`check-governance: FAIL: ${err}`);
    process.exit(1);
  }
  console.log(
    `check-governance: PASS (${result.checkedModules} modules <= ${MAX_MODULE_LINES}L, ${result.scannedFiles} files clean)`,
  );
}
