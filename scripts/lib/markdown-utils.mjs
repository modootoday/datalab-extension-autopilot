/**
 * Mask CommonMark fenced code blocks (any length >= 3 of ``` or ~~~) with
 * identical-length spaces (preserving newlines). Keeps inline code intact.
 * @param {string} text
 * @returns {string}
 */
export function maskFencedCode(text) {
  if (typeof text !== "string") return "";
  const lines = text.split("\n");
  let fenceChar = null;
  let fenceLen = 0;

  return lines
    .map((line) => {
      if (!fenceChar) {
        const open = line.match(/^[ \t]{0,3}(`{3,}|~{3,})/);
        if (open && !(open[1][0] === "`" && line.slice(open[0].length).includes("`"))) {
          fenceChar = open[1][0];
          fenceLen = open[1].length;
          return " ".repeat(line.length);
        }
        return line;
      }
      const closeRe = new RegExp(`^[ \\t]{0,3}${fenceChar}{${fenceLen},}[ \\t]*$`);
      if (closeRe.test(line)) {
        fenceChar = null;
        fenceLen = 0;
      }
      return " ".repeat(line.length);
    })
    .join("\n");
}

/**
 * Mask CommonMark fenced code blocks AND inline code spans with identical-length spaces.
 * @param {string} text
 * @returns {string}
 */
export function maskMarkdownCode(text) {
  return maskFencedCode(text).replace(/(`+)([^`\n]+?)\1/g, (m) => " ".repeat(m.length));
}

function stripHtmlCommentsOutsideCode(markdown) {
  const masked = maskMarkdownCode(markdown);
  const re = /<!--[\s\S]*?-->/g;
  let cursor = 0;
  let out = "";
  let m;
  while ((m = re.exec(masked)) !== null) {
    out += markdown.slice(cursor, m.index);
    cursor = re.lastIndex;
  }
  out += markdown.slice(cursor);
  return out;
}

/**
 * Compute GitHub-flavored Markdown (github-slugger compatible) heading anchor slugs.
 * Preserves underscores and single-space-to-dash mapping (so " — " yields "--").
 * @param {string} md
 * @returns {Set<string>}
 */
export function extractHeadingSlugs(md) {
  if (typeof md !== "string") return new Set();
  const stripped = maskFencedCode(md.replace(/\r\n/g, "\n"));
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

function pushLinkToken(rawToken, links) {
  const token = String(rawToken ?? "").trim().replace(/^<|>$/g, "").split(/\s+/)[0];
  if (!token || /^(?:https?:|mailto:|file:|data:|javascript:|tel:)/i.test(token)) return;
  const hashIdx = token.indexOf("#");
  const filePart = hashIdx === -1 ? token : token.slice(0, hashIdx);
  const anchor = hashIdx === -1 ? "" : token.slice(hashIdx + 1);
  links.push({ token, filePart, anchor });
}

/**
 * Extract non-URL markdown inline links, reference definitions, and HTML href/src links
 * outside fenced code blocks and inline code spans.
 * @param {string} markdown
 * @returns {Array<{ token: string, filePart: string, anchor: string }>}
 */
export function extractMarkdownLinks(markdown) {
  if (typeof markdown !== "string") return [];
  const stripped = maskMarkdownCode(markdown.replace(/\r\n/g, "\n"));
  const links = [];

  for (const m of stripped.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    pushLinkToken(m[1], links);
  }
  for (const m of stripped.matchAll(/^[ \t]{0,3}\[[^\]]+\]:[ \t]*<?([^>\s]+)>?/gm)) {
    pushLinkToken(m[1], links);
  }
  for (const m of stripped.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
    pushLinkToken(m[1] ?? m[2], links);
  }
  return links;
}

/**
 * Strip balanced top-level `<details>...</details>` blocks after stripping HTML comments
 * outside code blocks. Ignores `<details>` tags and comments inside arbitrary-length
 * fenced code blocks and inline code spans.
 * @param {string} markdown
 * @returns {{ ok: boolean, blockCount: number, stripped: string, error?: string }}
 */
export function stripBalancedDetails(markdown) {
  if (typeof markdown !== "string") return { ok: false, blockCount: 0, stripped: "", error: "invalid markdown" };
  const text = stripHtmlCommentsOutsideCode(markdown.replace(/\r\n/g, "\n"));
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
