#!/usr/bin/env node
import { existsSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { isDirectRun, isPathInside, isRealPathInside, isRegularFile, readText, walkFiles } from "./lib/fs-utils.mjs";
import { extractHeadingSlugs, extractMarkdownLinks } from "./lib/markdown-utils.mjs";

/**
 * Verify every relative Markdown/HTML link and `#anchor` inside a staged release directory.
 * Ensures links stay inside `stageDir` (lexically and via realpath), target regular files, and match heading slugs.
 * @param {string} stageDir
 * @returns {{ ok: boolean, filesChecked: number, linksChecked: number, errors: string[] }}
 */
export function checkStagedLinks(stageDir) {
  if (typeof stageDir !== "string" || !stageDir.trim() || !existsSync(stageDir)) {
    return { ok: false, filesChecked: 0, linksChecked: 0, errors: [`Staged directory not found: ${stageDir ?? ""}`] };
  }
  const root = resolve(stageDir);
  const mdFiles = walkFiles(root, (abs) => abs.endsWith(".md"));
  const slugCache = new Map();
  const slugsFor = (abs) => {
    if (!slugCache.has(abs)) slugCache.set(abs, extractHeadingSlugs(readText(abs)));
    return slugCache.get(abs);
  };

  let linksChecked = 0;
  const errors = [];
  for (const abs of mdFiles) {
    const rel = relative(root, abs).replace(/\\/g, "/");
    for (const { token, filePart, anchor } of extractMarkdownLinks(readText(abs))) {
      linksChecked += 1;
      const unsafe = Boolean(filePart) && (isAbsolute(filePart) || /^[A-Za-z]:/.test(filePart));
      const target = filePart ? resolve(dirname(abs), filePart) : abs;
      if (unsafe || !isPathInside(root, target)) {
        errors.push(`staged link escapes archive root in ${rel}: ${token}`);
      } else if (!existsSync(target)) {
        errors.push(`broken staged link in ${rel}: ${token}`);
      } else if (!isRealPathInside(root, target)) {
        errors.push(`staged link escapes archive root via symlink/junction in ${rel}: ${token}`);
      } else if (!isRegularFile(target)) {
        errors.push(`staged link must target a regular file in ${rel}: ${token}`);
      } else if (anchor && target.endsWith(".md") && !slugsFor(target).has(anchor.toLowerCase())) {
        errors.push(`broken staged anchor in ${rel}: ${token}`);
      }
    }
  }
  return { ok: errors.length === 0, filesChecked: mdFiles.length, linksChecked, errors };
}

if (isDirectRun(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !args[0].trim() || args[0].startsWith("--")) {
    console.error("check-staged-links: FAIL: Usage: node scripts/check-staged-links.mjs <stageDir>");
    process.exit(1);
  }
  const result = checkStagedLinks(args[0]);
  if (!result.ok) {
    for (const err of result.errors) console.error(`check-staged-links: FAIL: ${err}`);
    process.exit(1);
  }
  console.log(`check-staged-links: PASS (${result.filesChecked} docs, ${result.linksChecked} links & anchors verified)`);
}
