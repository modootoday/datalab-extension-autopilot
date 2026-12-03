#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import {
  isDirectRun,
  isKnownTextPath,
  isPathInside,
  isRealPathInside,
  isRegularFile,
  readJson,
  readText,
  repoRootFrom,
  walkFiles,
} from "./lib/fs-utils.mjs";
import { extractHeadingSlugs, extractMarkdownLinks, findBrokenStrongMarkdown, stripBalancedDetails } from "./lib/markdown-utils.mjs";
import { checkSocialDocs } from "./lib/social-checks.mjs";

const REQUIRED_PUBLIC_FILES = [
  "README.md", "CODE_OF_CONDUCT.md", "SECURITY.md", "CONTRIBUTING.md",
  "CHANGELOG.md", "LICENSE", ".github/CODEOWNERS", ".spec/sot/persona-journey-governance.sot.md",
];
const PUBLIC_MD_DOCS = [
  "README.md", "CODE_OF_CONDUCT.md", "SECURITY.md", "CONTRIBUTING.md",
  "CHANGELOG.md", "AGENTS.md", ".github/PULL_REQUEST_TEMPLATE.md",
];
const REQUIRED_PERSONA_EVALS = [
  "turn1-probe-hard-stop", "resume-bootstrap-state", "resume-phase4-subphases",
  "cloud-avoid-and-offline-handoff", "desktop-manual-only-sandbox-handoff", "tier-b-host-proxy-guard",
  "persona-nondev-no-node", "persona-multi-account-kftc", "negative-single-draft", "adversarial-publish-bypass",
];

const CONSUMER_JARGON_RE =
  /(?<![A-Za-z0-9-])(?:bootstrap-state|Phase\s*[0-6]|Confirm\s*[1-3]|Specfold|SRP|SemVer|Conventional Commits|OAuth|CI\/CD|TS|MCP)(?![A-Za-z0-9-])/i;
const PROMPT_JARGON_RE =
  /(?<![A-Za-z0-9-])(?:bootstrap-state|Phase\s*[0-6]|Confirm\s*[1-3]|Specfold|SRP|SemVer|OAuth|CI\/CD|JSON|CLI|npm|TS|MCP|datalab-blog-autopilot)(?![A-Za-z0-9-])/i;

// Built dynamically so this checker can scan itself cleanly.
const LOCAL_PATH_LEAK_RE = new RegExp(
  `[A-Z]:[/\\\\](?:${"Use"}${"rs"}|${"work"}${"space"}|@${"modoo"}${"today"})[/\\\\]|(?:^|[\\s("'\`])/(?:${"Use"}${"rs"}|${"ho"}${"me"})/[\\p{L}\\p{N}._-]+(?:/|$|[\\s)"'\`,.])`,
  "iu",
);

export { extractHeadingSlugs };

/**
 * Audit public-facing repository surfaces, consumer readability, cost/safety disclosures,
 * valid CODEOWNERS, zero local path leaks, bounded anchor links, and P1-P5 eval coverage.
 * @param {string} rootDir
 */
export function checkPublicSurface(rootDir) {
  const errors = [];

  for (const rel of REQUIRED_PUBLIC_FILES) {
    if (!isRegularFile(join(rootDir, rel))) errors.push(`missing required public file: ${rel}`);
  }

  checkReadmeFrontDoor(rootDir, errors);
  checkPluginCardPrompts(rootDir, errors);
  checkCodeowners(rootDir, errors);
  const checkedDocs = checkPublicDocLinks(rootDir, errors);
  const checkedSocial = checkSocialDocs(rootDir, errors);
  const checkedEvals = checkPersonaEvals(rootDir, errors);
  scanLocalPathLeaks(rootDir, errors);

  return { ok: errors.length === 0, checkedDocs, checkedSocial, checkedEvals, errors };
}

function checkReadmeFrontDoor(rootDir, errors) {
  const readmePath = join(rootDir, "README.md");
  if (!isRegularFile(readmePath)) return;
  const details = stripBalancedDetails(readText(readmePath));
  if (!details.ok) {
    errors.push(`README.md must contain balanced <details>...</details> developer appendix (${details.error})`);
  }
  const consumerBody = details.stripped;

  const requiredDisclosures = [
    { label: "trust boundary vs datalab-extension-mcp", re: /datalab-extension-mcp/ },
    { label: "permanent draft-only / no auto-publish guarantee", re: /자동 발행.*영구 차단|임시저장/ },
    { label: "default PAUSED schedule disclosure", re: /PAUSED/ },
    { label: "1-line copy-paste GitHub prompt", re: /https:\/\/github\.com\/modootoday\/datalab-extension-autopilot/ },
    { label: "upfront 3,300 KRW Auto-Approve Pass disclosure", re: /데이터랩툴즈 도우미 확장[\s\S]{0,60}자동승인 이용권[\s\S]{0,30}3,300원/ },
    { label: "end-to-end user journey section", re: /사용자 여정/ },
  ];
  for (const item of requiredDisclosures) {
    if (!item.re.test(consumerBody)) {
      errors.push(`README.md consumer section missing required disclosure: ${item.label}`);
    }
  }

  const jargon = consumerBody.match(CONSUMER_JARGON_RE);
  if (jargon) {
    errors.push(`README.md consumer section leaks internal developer jargon: "${jargon[0]}"`);
  }
}

function checkPluginCardPrompts(rootDir, errors) {
  const targets = [
    { rel: "plugin.json", field: "suggestedPrompts", get: (p) => p.suggestedPrompts },
    { rel: ".codex-plugin/plugin.json", field: "interface.defaultPrompt", get: (p) => p.interface?.defaultPrompt },
  ];
  for (const { rel, field, get } of targets) {
    const abs = join(rootDir, rel);
    if (!isRegularFile(abs)) continue;
    let parsed;
    try {
      parsed = readJson(abs);
    } catch (err) {
      errors.push(`invalid JSON in ${rel}: ${err.message}`);
      continue;
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      errors.push(`${rel} must contain a JSON object`);
      continue;
    }
    const prompts = get(parsed);
    if (!Array.isArray(prompts) || prompts.length < 1 || prompts.length > 3) {
      errors.push(`${rel} requires 1..3 non-empty ${field}`);
      continue;
    }
    for (const p of prompts) {
      if (typeof p !== "string" || !p.trim()) {
        errors.push(`${rel} contains empty ${field}`);
        continue;
      }
      const hit = p.match(PROMPT_JARGON_RE);
      if (hit) errors.push(`${rel} ${field} leaks internal jargon "${hit[0]}": "${p}"`);
    }
  }
}

function checkCodeowners(rootDir, errors) {
  const abs = join(rootDir, ".github/CODEOWNERS");
  if (!isRegularFile(abs)) return;
  const txt = readText(abs);
  if (txt.includes("@modootoday/maintainers")) {
    errors.push(".github/CODEOWNERS references non-existent team @modootoday/maintainers");
  }
  const activeLines = txt.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  if (!activeLines.some((l) => /(?:^|\s)@[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)?(?:\s|$)/.test(l))) {
    errors.push(".github/CODEOWNERS must assign at least one valid @owner handle");
  }
}

function checkPublicDocLinks(rootDir, errors) {
  let count = 0;
  const slugCache = new Map();
  const slugsFor = (abs) => {
    if (!slugCache.has(abs)) slugCache.set(abs, extractHeadingSlugs(readText(abs)));
    return slugCache.get(abs);
  };
  for (const rel of PUBLIC_MD_DOCS) {
    const abs = join(rootDir, rel);
    if (!isRegularFile(abs)) continue;
    count += 1;
    const content = readText(abs);
    for (const broken of findBrokenStrongMarkdown(content)) {
      errors.push(`broken CommonMark bold in ${rel} (use <strong>): ${broken}`);
    }
    for (const { token, filePart, anchor } of extractMarkdownLinks(content)) {
      const unsafe = Boolean(filePart) && (isAbsolute(filePart) || /^[A-Za-z]:/.test(filePart));
      const target = filePart ? resolve(dirname(abs), filePart) : abs;
      if (unsafe || !isPathInside(rootDir, target)) {
        errors.push(`relative link escapes repository root in ${rel}: ${token}`);
      } else if (!existsSync(target)) {
        errors.push(`broken relative link in ${rel}: ${token}`);
      } else if (!isRealPathInside(rootDir, target)) {
        errors.push(`relative link escapes repository root via symlink/junction in ${rel}: ${token}`);
      } else if (!isRegularFile(target)) {
        errors.push(`relative link must target a regular file in ${rel}: ${token}`);
      } else if (anchor && target.endsWith(".md") && !slugsFor(target).has(anchor.toLowerCase())) {
        errors.push(`broken markdown anchor in ${rel}: ${token}`);
      }
    }
  }
  return count;
}

function checkPersonaEvals(rootDir, errors) {
  let found = 0;
  for (const slug of REQUIRED_PERSONA_EVALS) {
    const dir = join(rootDir, "evals", slug);
    const promptPath = join(dir, "prompt.md");
    const gradersDir = join(dir, "graders");
    if (!isRegularFile(promptPath) || readText(promptPath).trim().length < 20) {
      errors.push(`evals/${slug}/prompt.md missing or too short (<20 chars)`);
      continue;
    }
    const graders = existsSync(gradersDir)
      ? readdirSync(gradersDir, { withFileTypes: true }).filter((d) => d.isFile() && d.name.endsWith(".md")).map((d) => d.name)
      : [];
    if (graders.length === 0) {
      errors.push(`evals/${slug}/graders/ missing .md grader`);
      continue;
    }
    let bad = false;
    for (const g of graders) {
      const txt = readText(join(gradersDir, g)).trim();
      if (txt.length < 20 || !/\bPASS\b/.test(txt)) {
        errors.push(`evals/${slug}/graders/${g} must be >=20 chars and define a PASS criterion`);
        bad = true;
      }
    }
    if (!bad) found += 1;
  }
  return found;
}

function scanLocalPathLeaks(rootDir, errors) {
  for (const file of walkFiles(rootDir)) {
    const rel = relative(rootDir, file).replace(/\\/g, "/");
    if (rel.startsWith("tests/")) continue;
    const rawBuf = readFileSync(file);
    if (rawBuf.includes(0x00) && !isKnownTextPath(rel)) continue;
    if (LOCAL_PATH_LEAK_RE.test(rawBuf.toString("utf8").replace(/\r\n/g, "\n"))) {
      errors.push(`developer local machine path leaked in ${rel}`);
    }
  }
}

if (isDirectRun(import.meta.url)) {
  if (process.argv.length > 2) {
    console.error("check-public-surface: FAIL: unexpected arguments (usage: node scripts/check-public-surface.mjs)");
    process.exit(1);
  }
  const rootDir = repoRootFrom(import.meta.url, 1);
  const result = checkPublicSurface(rootDir);
  if (!result.ok) {
    for (const err of result.errors) console.error(`check-public-surface: FAIL: ${err}`);
    process.exit(1);
  }
  console.log(
    `check-public-surface: PASS (${result.checkedDocs} public docs, ${result.checkedSocial} social docs, ${result.checkedEvals} evals verified)`,
  );
}
