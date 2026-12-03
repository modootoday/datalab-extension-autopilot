import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { isRegularFile, readText } from "./fs-utils.mjs";
import { findBrokenStrongMarkdown } from "./markdown-utils.mjs";

export const MAX_THREADS_CHARS = 500;
export const MAX_X_WEIGHTED_CHARS = 280;
const URL_RE = /https?:\/\/[^\s"'<>()]+/gi;

/**
 * Measure Threads character length (1 per char; 4+ byte UTF-8 emoji counted by UTF-8 byte length).
 * @param {string} text
 * @returns {number}
 */
export function measureThreadsLength(text) {
  let total = 0;
  for (const ch of String(text ?? "").replace(/\r\n/g, "\n").trim()) {
    const bytes = Buffer.byteLength(ch, "utf8");
    total += bytes >= 4 ? bytes : 1;
  }
  return total;
}

/**
 * Measure X (Twitter) weighted character length (URLs = 23, ASCII = 1, non-ASCII/emoji = 2).
 * @param {string} text
 * @returns {number}
 */
export function measureXWeightedLength(text) {
  const normalized = String(text ?? "").replace(/\r\n/g, "\n").trim();
  let urlCount = 0;
  const withoutUrls = normalized.replace(URL_RE, () => {
    urlCount += 1;
    return "";
  });
  let total = urlCount * 23;
  for (const ch of withoutUrls) {
    total += ch.codePointAt(0) <= 0x7f ? 1 : 2;
  }
  return total;
}

/**
 * Extract fenced ```text blocks from a markdown section slice.
 * @param {string} markdown
 * @param {string} sectionPrefix
 * @returns {Array<{ index: number, text: string }>}
 */
export function extractSectionTextBlocks(markdown, sectionPrefix) {
  const src = String(markdown ?? "").replace(/\r\n/g, "\n");
  const start = src.indexOf(sectionPrefix);
  if (start === -1) return [];
  const nextHeading = src.slice(start + sectionPrefix.length).search(/\n## /);
  const section = nextHeading === -1 ? src.slice(start) : src.slice(start, start + sectionPrefix.length + nextHeading);
  const blocks = [];
  let idx = 0;
  for (const m of section.matchAll(/```text\n([\s\S]*?)```/g)) {
    idx += 1;
    blocks.push({ index: idx, text: m[1].trim() });
  }
  return blocks;
}

/**
 * Validate docs/social/*.md for broken CommonMark bold and sns-kit.ko.md Threads/X length limits.
 * @param {string} rootDir
 * @param {string[]} errors
 * @returns {number}
 */
export function checkSocialDocs(rootDir, errors) {
  const socialDir = join(rootDir, "docs", "social");
  if (!existsSync(socialDir)) return 0;
  let checked = 0;
  for (const entry of readdirSync(socialDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const abs = join(socialDir, entry.name);
    if (!isRegularFile(abs)) continue;
    checked += 1;
    const content = readText(abs);
    for (const broken of findBrokenStrongMarkdown(content)) {
      errors.push(`broken CommonMark bold in docs/social/${entry.name} (use <strong>): ${broken}`);
    }
  }
  const snsKit = join(socialDir, "sns-kit.ko.md");
  if (isRegularFile(snsKit)) {
    const content = readText(snsKit);
    const threads = extractSectionTextBlocks(content, "## 1. Threads");
    if (threads.length === 0) errors.push("docs/social/sns-kit.ko.md missing Threads text blocks");
    for (const b of threads) {
      const len = measureThreadsLength(b.text);
      if (len > MAX_THREADS_CHARS) {
        errors.push(`docs/social/sns-kit.ko.md Threads block #${b.index} is ${len} chars (max ${MAX_THREADS_CHARS})`);
      }
    }
    const xBlocks = extractSectionTextBlocks(content, "## 2. X");
    if (xBlocks.length === 0) errors.push("docs/social/sns-kit.ko.md missing X text blocks");
    for (const b of xBlocks) {
      const len = measureXWeightedLength(b.text);
      if (len > MAX_X_WEIGHTED_CHARS) {
        errors.push(`docs/social/sns-kit.ko.md X block #${b.index} is ${len} weighted chars (max ${MAX_X_WEIGHTED_CHARS})`);
      }
    }
  }
  return checked;
}
