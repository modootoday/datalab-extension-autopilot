/**
 * Compute GitHub-flavored Markdown (github-slugger compatible) heading anchor slugs.
 * Preserves underscores and single-space-to-dash mapping (so " — " yields "--").
 * @param {string} md
 * @returns {Set<string>}
 */
export function extractHeadingSlugs(md) {
  if (typeof md !== "string") return new Set();
  const stripped = md.replace(/\r\n/g, "\n").replace(/```[\s\S]*?```/g, "");
  const slugs = new Set();
  const seen = new Map();
  for (const line of stripped.split("\n")) {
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

/**
 * Extract non-URL markdown links `{ token, filePart, anchor }` outside code blocks/inline code.
 * @param {string} markdown
 * @returns {Array<{ token: string, filePart: string, anchor: string }>}
 */
export function extractMarkdownLinks(markdown) {
  if (typeof markdown !== "string") return [];
  const stripped = markdown.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]+`/g, "");
  const links = [];
  const re = /\[[^\]]*\]\(([^)]+)\)/g;
  let m;
  while ((m = re.exec(stripped)) !== null) {
    const token = m[1].trim().split(/\s+/)[0];
    if (!token || /^(https?:|mailto:|file:)/i.test(token)) continue;
    const hashIdx = token.indexOf("#");
    const filePart = hashIdx === -1 ? token : token.slice(0, hashIdx);
    const anchor = hashIdx === -1 ? "" : token.slice(hashIdx + 1);
    links.push({ token, filePart, anchor });
  }
  return links;
}

function maskMarkdownCode(text) {
  const blank = (m) => " ".repeat(m.length);
  return text
    .replace(/```[\s\S]*?```/g, blank)
    .replace(/~~~[\s\S]*?~~~/g, blank)
    .replace(/`[^`\n]+`/g, blank);
}

/**
 * Strip balanced top-level `<details>...</details>` blocks after removing HTML comments.
 * Ignores `<details>` tags inside fenced code blocks or inline code spans.
 * Reports errors for missing, unclosed, stray-closed, or nested `<details>` tags.
 * @param {string} markdown
 * @returns {{ ok: boolean, blockCount: number, stripped: string, error?: string }}
 */
export function stripBalancedDetails(markdown) {
  if (typeof markdown !== "string") return { ok: false, blockCount: 0, stripped: "", error: "invalid markdown" };
  const text = markdown.replace(/<!--[\s\S]*?-->/g, "");
  const scanText = maskMarkdownCode(text);
  const tagRe = /<details\b[^>]*>|<\/details>/gi;
  let depth = 0;
  let blockCount = 0;
  let cursor = 0;
  let out = "";
  let m;

  while ((m = tagRe.exec(scanText)) !== null) {
    const isClose = m[0].toLowerCase().startsWith("</");
    if (!isClose) {
      if (depth > 0) {
        return { ok: false, blockCount, stripped: text, error: "nested <details> tags are forbidden" };
      }
      out += text.slice(cursor, m.index);
      depth = 1;
    } else {
      if (depth === 0) {
        return { ok: false, blockCount, stripped: text, error: "unmatched </details> closing tag" };
      }
      depth = 0;
      blockCount += 1;
      cursor = tagRe.lastIndex;
    }
  }
  if (depth !== 0) {
    return { ok: false, blockCount, stripped: text, error: "unclosed <details> tag" };
  }
  out += text.slice(cursor);
  if (blockCount < 1) {
    return { ok: false, blockCount: 0, stripped: out, error: "missing <details>...</details> developer appendix" };
  }
  return { ok: true, blockCount, stripped: out };
}
