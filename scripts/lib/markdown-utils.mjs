import { scanMarkdown } from "./markdown-scanner.mjs";

const UNESCAPE_MD_RE = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g;

function safeDecode(str) {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

export { scanMarkdown };

/**
 * Compute GitHub-flavored Markdown (github-slugger compatible) heading anchor slugs.
 * Preserves underscores, inline code text, leading 0-3 spaces, and single-space-to-dash mapping.
 * @param {string} md
 * @returns {Set<string>}
 */
export function extractHeadingSlugs(md) {
  if (typeof md !== "string") return new Set();
  const { masked } = scanMarkdown(md, { maskInline: false });
  const slugs = new Set();
  const seen = new Map();
  for (const line of masked.split("\n")) {
    const m = line.match(/^[ \t]{0,3}#{1,6}\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const base = m[1]
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .toLowerCase()
      .replace(/[^\p{L}\p{N} _-]/gu, "")
      .trim()
      .replace(/ /g, "-");
    if (!base) continue;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    slugs.add(count === 0 ? base : `${base}-${count}`);
  }
  return slugs;
}

function pushDestination(rawDest, links) {
  const token = String(rawDest ?? "").trim().replace(UNESCAPE_MD_RE, "$1");
  if (!token || /^(?:https?:|mailto:|file:|data:|javascript:|tel:)/i.test(token)) return;
  const hashIdx = token.indexOf("#");
  const rawFile = hashIdx === -1 ? token : token.slice(0, hashIdx);
  const rawAnchor = hashIdx === -1 ? "" : token.slice(hashIdx + 1);
  links.push({ token, filePart: safeDecode(rawFile), anchor: safeDecode(rawAnchor) });
}

function extractInlineLinks(stripped, links) {
  for (let i = 0; i < stripped.length; i += 1) {
    if (stripped[i] !== "]" || stripped[i + 1] !== "(") continue;
    let j = i + 2;
    while (j < stripped.length && (stripped[j] === " " || stripped[j] === "\t")) j += 1;
    if (j >= stripped.length) break;
    if (stripped[j] === "<") {
      const endAngle = stripped.indexOf(">", j + 1);
      if (endAngle === -1 || stripped.slice(j + 1, endAngle).includes("\n")) continue;
      pushDestination(stripped.slice(j + 1, endAngle), links);
      i = endAngle;
      continue;
    }
    let depth = 0;
    const start = j;
    while (j < stripped.length) {
      const ch = stripped[j];
      if (ch === "\\" && j + 1 < stripped.length) {
        j += 2;
        continue;
      }
      if (ch === "(") depth += 1;
      else if (ch === ")") {
        if (depth === 0) break;
        depth -= 1;
      } else if (/\s/.test(ch)) break;
      j += 1;
    }
    if (j > start) pushDestination(stripped.slice(start, j), links);
    i = j;
  }
}

/**
 * Extract non-URL inline links, single/multiline reference definitions, and quoted/unquoted HTML href/src links
 * outside fenced/indented code blocks, inline code spans, and HTML comments.
 * @param {string} markdown
 * @returns {Array<{ token: string, filePart: string, anchor: string }>}
 */
export function extractMarkdownLinks(markdown) {
  if (typeof markdown !== "string") return [];
  const { masked } = scanMarkdown(markdown);
  const links = [];
  extractInlineLinks(masked, links);
  for (const m of masked.matchAll(/^[ \t]{0,3}\[[^\]]+\]:[ \t]*(?:\n[ \t]*)?(?:<([^>\n]+)>|(\S+))/gm)) {
    pushDestination(m[1] ?? m[2], links);
  }
  for (const tag of masked.matchAll(/<[a-zA-Z][^>]*>/g)) {
    for (const m of tag[0].matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/gi)) {
      pushDestination(m[1] ?? m[2] ?? m[3], links);
    }
    for (const m of tag[0].matchAll(/\bsrcset\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/gi)) {
      for (const candidate of String(m[1] ?? m[2] ?? m[3] ?? "").split(",")) {
        const url = candidate.trim().split(/\s+/)[0];
        if (url) pushDestination(url, links);
      }
    }
  }
  return links;
}

/**
 * Strip balanced top-level `<details>...</details>` blocks while ignoring `<details>` tags
 * and HTML comments inside fenced/indented code blocks or inline code spans.
 * @param {string} markdown
 * @returns {{ ok: boolean, blockCount: number, stripped: string, error?: string }}
 */
export function stripBalancedDetails(markdown) {
  if (typeof markdown !== "string") return { ok: false, blockCount: 0, stripped: "", error: "invalid markdown" };
  const { masked, noComments } = scanMarkdown(markdown);
  const tagRe = /<details\b[^>]*>|<\/details>/gi;
  let depth = 0;
  let blockCount = 0;
  let cursor = 0;
  let out = "";
  let m;

  while ((m = tagRe.exec(masked)) !== null) {
    const isClose = m[0].toLowerCase().startsWith("</");
    if (!isClose) {
      if (depth > 0) return { ok: false, blockCount, stripped: noComments, error: "nested <details> tags are forbidden" };
      out += noComments.slice(cursor, m.index);
      depth = 1;
    } else {
      if (depth === 0) return { ok: false, blockCount, stripped: noComments, error: "unmatched </details> closing tag" };
      depth = 0;
      blockCount += 1;
      cursor = tagRe.lastIndex;
    }
  }
  if (depth !== 0) return { ok: false, blockCount, stripped: noComments, error: "unclosed <details> tag" };
  out += noComments.slice(cursor);
  if (blockCount < 1) return { ok: false, blockCount: 0, stripped: out, error: "missing <details>...</details> developer appendix" };
  return { ok: true, blockCount, stripped: out };
}

/**
 * Detect CommonMark `**...**` strong spans that fail to render on GitHub when closing `**`
 * follows punctuation and is directly followed by a letter/digit (e.g. `**무료(MIT)**입니다`).
 * @param {string} markdown
 * @returns {string[]}
 */
export function findBrokenStrongMarkdown(markdown) {
  if (typeof markdown !== "string") return [];
  const { masked } = scanMarkdown(markdown);
  const re = /\*\*[^*\r\n]+[)\]}'"»”’!?.,:;]\*\*(?=[\p{L}\p{N}])/gu;
  return [...masked.matchAll(re)].map((m) => m[0]);
}
