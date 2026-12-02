#!/usr/bin/env node
import { existsSync, readdirSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import {
  countLines,
  isDirectRun,
  isPathInside,
  isRealPathInside,
  isRegularFile,
  parseFrontmatter,
  readJson,
  readText,
  repoRootFrom,
  walkFiles,
} from "./lib/fs-utils.mjs";
import { extractHeadingSlugs, extractMarkdownLinks } from "./lib/markdown-utils.mjs";

export const MAX_SKILL_MD_LINES = 180;
const FORBIDDEN_SKILL_PREFIX = "datalab-";
const ASCII_PRINTABLE_RE = /^[\x20-\x7e]+$/;

/**
 * Extract relative markdown file links (excluding URLs and same-file anchors).
 * @param {string} markdown
 * @returns {string[]}
 */
export function extractRelativeLinks(markdown) {
  return extractMarkdownLinks(markdown).map((l) => l.filePart).filter(Boolean);
}

/**
 * Validate all skills under skills/<slug>/SKILL.md including GFM #anchor links.
 * @param {string} rootDir
 */
export function checkSkills(rootDir) {
  const errors = [];
  const skillsRoot = join(rootDir, "skills");
  if (!existsSync(skillsRoot)) {
    return { ok: false, skillCount: 0, linkCount: 0, errors: ["skills/ directory is missing"] };
  }

  let pkgVersion = "";
  try {
    pkgVersion = String(readJson(join(rootDir, "package.json"))?.version ?? "");
  } catch (err) {
    return { ok: false, skillCount: 0, linkCount: 0, errors: [`invalid package.json: ${err.message}`] };
  }

  const slugs = readdirSync(skillsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  if (slugs.length === 0) errors.push("skills/ must contain at least one skill directory");

  let linkCount = 0;
  for (const slug of slugs) {
    if (slug.startsWith(FORBIDDEN_SKILL_PREFIX)) {
      errors.push(`skill slug "${slug}" must not start with "${FORBIDDEN_SKILL_PREFIX}" (legacy-skills collision)`);
    }
    const skillDir = join(skillsRoot, slug);
    const skillMdPath = join(skillDir, "SKILL.md");
    if (!existsSync(skillMdPath)) {
      errors.push(`missing SKILL.md in skills/${slug}`);
      continue;
    }

    const lines = countLines(skillMdPath);
    if (lines > MAX_SKILL_MD_LINES) {
      errors.push(`skills/${slug}/SKILL.md has ${lines} lines (max ${MAX_SKILL_MD_LINES} for progressive disclosure)`);
    }

    const parsed = parseFrontmatter(readText(skillMdPath));
    if (!parsed) {
      errors.push(`skills/${slug}/SKILL.md missing valid YAML frontmatter`);
      continue;
    }

    validateFrontmatter(slug, skillDir, parsed.data, pkgVersion, errors);
    linkCount += validateMarkdownLinks(skillDir, errors);
  }

  return { ok: errors.length === 0, skillCount: slugs.length, linkCount, errors };
}

function validateFrontmatter(slug, skillDir, fm, pkgVersion, errors) {
  if (fm.name !== slug) errors.push(`skills/${slug}/SKILL.md frontmatter name "${fm.name}" !== directory "${slug}"`);
  const desc = String(fm.description ?? "");
  if (desc.length < 40 || !ASCII_PRINTABLE_RE.test(desc)) {
    errors.push(`skills/${slug}/SKILL.md description must be pure ASCII English (>=40 chars)`);
  }
  if (!/Use when/i.test(desc) || !/Not for/i.test(desc)) {
    errors.push(`skills/${slug}/SKILL.md description must contain both "Use when" and "Not for"`);
  }

  const meta = fm.metadata ?? {};
  if (meta.version !== pkgVersion) {
    errors.push(`skills/${slug}/SKILL.md metadata.version "${meta.version}" !== package.json "${pkgVersion}"`);
  }
  if (meta.tier !== "free") errors.push(`skills/${slug}/SKILL.md metadata.tier must be "free" (got "${meta.tier}")`);
  if (meta.install !== "optional") errors.push(`skills/${slug}/SKILL.md metadata.install must be "optional" (got "${meta.install}")`);
  if (!["L1", "L2", "L3", "L4", "L5"].includes(meta.level)) {
    errors.push(`skills/${slug}/SKILL.md metadata.level invalid: "${meta.level}"`);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(meta.domain ?? ""))) {
    errors.push(`skills/${slug}/SKILL.md requires kebab-case metadata.domain`);
  }
  if (existsSync(join(skillDir, "scripts")) && meta.approval !== "scripts") {
    errors.push(`skills/${slug}/SKILL.md requires metadata.approval: scripts when scripts/ exists`);
  }
  const bins = meta.requires?.bin;
  if (!Array.isArray(bins) || bins.length === 0) {
    errors.push(`skills/${slug}/SKILL.md requires non-empty metadata.requires.bin`);
  }
  const locales = Array.isArray(meta.locales) ? meta.locales : [];
  if (locales.length === 0) errors.push(`skills/${slug}/SKILL.md requires metadata.locales (e.g. [ko])`);
  for (const loc of locales) {
    const locFiles = walkFiles(join(skillDir, "references"), (abs) => abs.endsWith(`.${loc}.md`));
    if (locFiles.length === 0) errors.push(`skills/${slug} declares locale "${loc}" but has no references/*.${loc}.md`);
  }
}

function validateMarkdownLinks(skillDir, errors) {
  const skillRoot = resolve(skillDir);
  const mdFiles = walkFiles(skillDir, (abs) => abs.endsWith(".md"));
  const slugCache = new Map();
  const slugsFor = (abs) => {
    if (!slugCache.has(abs)) slugCache.set(abs, extractHeadingSlugs(readText(abs)));
    return slugCache.get(abs);
  };
  let totalLinks = 0;
  for (const mdFile of mdFiles) {
    for (const { token, filePart, anchor } of extractMarkdownLinks(readText(mdFile))) {
      totalLinks += 1;
      const unsafePath = Boolean(filePart) && (isAbsolute(filePart) || /^[A-Za-z]:/.test(filePart));
      const target = filePart ? resolve(dirname(mdFile), filePart) : mdFile;
      if (unsafePath || !isPathInside(skillRoot, target)) {
        errors.push(`markdown link escapes skill root in ${mdFile.replace(/\\/g, "/")}: ${token}`);
      } else if (!existsSync(target)) {
        errors.push(`broken markdown link in ${mdFile.replace(/\\/g, "/")}: ${token}`);
      } else if (!isRealPathInside(skillRoot, target)) {
        errors.push(`markdown link escapes skill root via symlink/junction in ${mdFile.replace(/\\/g, "/")}: ${token}`);
      } else if (!isRegularFile(target)) {
        errors.push(`markdown link must target a regular file in ${mdFile.replace(/\\/g, "/")}: ${token}`);
      } else if (anchor && target.endsWith(".md") && !slugsFor(target).has(anchor.toLowerCase())) {
        errors.push(`broken markdown anchor in ${mdFile.replace(/\\/g, "/")}: ${token}`);
      }
    }
  }
  return totalLinks;
}

if (isDirectRun(import.meta.url)) {
  if (process.argv.length > 2) {
    console.error("check-skills: FAIL: unexpected arguments (usage: node scripts/check-skills.mjs)");
    process.exit(1);
  }
  const rootDir = repoRootFrom(import.meta.url, 1);
  const result = checkSkills(rootDir);
  if (!result.ok) {
    for (const err of result.errors) console.error(`check-skills: FAIL: ${err}`);
    process.exit(1);
  }
  console.log(`check-skills: PASS (${result.skillCount} skill(s), ${result.linkCount} relative/anchor links verified)`);
}
