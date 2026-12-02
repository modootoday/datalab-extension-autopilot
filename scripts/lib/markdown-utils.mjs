const blankNonNewlines = (s) => s.replace(/[^\n]/g, " ");

function safeDecode(str) {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

function findMatchingBackticks(src, start, runLen) {
  let j = start;
  while (j < src.length) {
    if (src[j] === "\n" && src[j + 1] === "\n") return -1;
    if (src[j] === "`") {
      let end = j;
      while (end < src.length && src[end] === "`") end += 1;
      if (end - j === runLen) return end;
      j = end;
      continue;
    }
    j += 1;
  }
  return -1;
}

/**
 * Single-pass CommonMark-aware scanner returning 1:1 length-aligned strings:
 * - `masked`: fenced code blocks, HTML comments, and (optionally) inline code spans blanked to spaces.
 * - `noComments`: only HTML comments outside code blanked to spaces; code preserved verbatim.
 * @param {string} markdown
 * @param {{ maskInline?: boolean }} [opts]
 * @returns {{ masked: string, noComments: string }}
 */
export function scanMarkdown(markdown, opts = {}) {
  if (typeof markdown !== "string") return { masked: "", noComments: "" };
  const maskInline = opts.maskInline !== false;
  const src = markdown.replace(/\r\n/g, "\n");
  let masked = "";
  let noComments = "";
  let i = 0;

  while (i < src.length) {
    if (i === 0 || src[i - 1] === "\n") {
      const nl = src.indexOf("\n", i);
      const lineEnd = nl === -1 ? src.length : nl;
      const line = src.slice(i, lineEnd);
      const open = line.match(/^[ \t]{0,3}(`{3,}|~{3,})/);
      if (open && !(open[1][0] === "`" && line.slice(open[0].length).includes("`"))) {
        const closeRe = new RegExp(`^[ \\t]{0,3}${open[1][0]}{${open[1].length},}[ \\t]*$`);
        let cursor = nl === -1 ? src.length : nl + 1;
        while (cursor < src.length) {
          const nextNl = src.indexOf("\n", cursor);
          const nextEnd = nextNl === -1 ? src.length : nextNl;
          const curLine = src.slice(cursor, nextEnd);
          cursor = nextNl === -1 ? src.length : nextNl + 1;
          if (closeRe.test(curLine)) break;
        }
        const seg = src.slice(i, cursor);
        masked += blankNonNewlines(seg);
        noComments += seg;
        i = cursor;
        continue;
      }
    }

    if (src.startsWith("<!--", i)) {
      const close = src.indexOf("-->", i + 4);
      const end = close === -1 ? src.length : close + 3;
      const blank = blankNonNewlines(src.slice(i, end));
      masked += blank;
      noComments += blank;
      i = end;
      continue;
    }

    if (src[i] === "`") {
      let runEnd = i;
      while (runEnd < src.length && src[runEnd] === "`") runEnd += 1;
      const runLen = runEnd - i;
      const closeEnd = findMatchingBackticks(src, runEnd, runLen);
      if (closeEnd !== -1) {
        const seg = src.slice(i, closeEnd);
        masked += maskInline ? blankNonNewlines(seg) : seg;
        noComments += seg;
        i = closeEnd;
        continue;
      }
      const lit = src.slice(i, runEnd);
      masked += lit;
      noComments += lit;
      i = runEnd;
      continue;
    }

    masked += src[i];
    noComments += src[i];
    i += 1;
  }
  return { masked, noComments };
}

/**
 * Compute GitHub-flavored Markdown (github-slugger compatible) heading anchor slugs.
 * Preserves underscores, inline code text, and single-space-to-dash mapping.
 * @param {string} md
 * @returns {Set<string>}
 */
export function extractHeadingSlugs(md) {
  if (typeof md !== "string") return new Set();
  const { masked } = scanMarkdown(md, { maskInline: false });
  const slugs = new Set();
  const seen = new Map();
  for (const line of masked.split("\n")) {
    const m = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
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
  const token = String(rawDest ?? "").trim();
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
      } else if (/\s/.test(ch)) {
        break;
      }
      j += 1;
    }
    if (j > start) pushDestination(stripped.slice(start, j), links);
    i = j;
  }
}

/**
 * Extract non-URL inline markdown links (supporting balanced parens and `<path with space>`),
 * reference definitions, and HTML href/src attributes outside code blocks and HTML comments.
 * @param {string} markdown
 * @returns {Array<{ token: string, filePart: string, anchor: string }>}
 */
export function extractMarkdownLinks(markdown) {
  if (typeof markdown !== "string") return [];
  const { masked } = scanMarkdown(markdown);
  const links = [];
  extractInlineLinks(masked, links);
  for (const m of masked.matchAll(/^[ \t]{0,3}\[[^\]]+\]:[ \t]*(?:<([^>\n]+)>|(\S+))/gm)) {
    pushDestination(m[1] ?? m[2], links);
  }
  for (const m of masked.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
    pushDestination(m[1] ?? m[2], links);
  }
  return links;
}

/**
 * Strip balanced top-level `<details>...</details>` blocks while ignoring `<details>` tags
 * and HTML comments inside fenced code blocks or inline code spans.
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
      if (depth > 0) {
        return { ok: false, blockCount, stripped: noComments, error: "nested <details> tags are forbidden" };
      }
      out += noComments.slice(cursor, m.index);
      depth = 1;
    } else {
      if (depth === 0) {
        return { ok: false, blockCount, stripped: noComments, error: "unmatched </details> closing tag" };
      }
      depth = 0;
      blockCount += 1;
      cursor = tagRe.lastIndex;
    }
  }
  if (depth !== 0) {
    return { ok: false, blockCount, stripped: noComments, error: "unclosed <details> tag" };
  }
  out += noComments.slice(cursor);
  if (blockCount < 1) {
    return { ok: false, blockCount: 0, stripped: out, error: "missing <details>...</details> developer appendix" };
  }
  return { ok: true, blockCount, stripped: out };
}
