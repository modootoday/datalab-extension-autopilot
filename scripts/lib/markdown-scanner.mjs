const blankNonNewlines = (s) => s.replace(/[^\n]/g, " ");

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
 * - `masked`: fenced & 4-space indented code blocks, HTML comments (incl. `<!-->`/`<!--->`),
 *   and (optionally) inline code spans blanked to spaces.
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
  let prevBlank = true;
  let inIndented = false;
  let i = 0;

  while (i < src.length) {
    if (i === 0 || src[i - 1] === "\n") {
      const nl = src.indexOf("\n", i);
      const lineEnd = nl === -1 ? src.length : nl;
      const line = src.slice(i, lineEnd);
      const nextPos = nl === -1 ? src.length : nl + 1;

      if (/^[ \t]*$/.test(line)) {
        const seg = src.slice(i, nextPos);
        masked += seg;
        noComments += seg;
        prevBlank = true;
        inIndented = false;
        i = nextPos;
        continue;
      }

      const open = line.match(/^[ \t]{0,3}(`{3,}|~{3,})/);
      if (open && !(open[1][0] === "`" && line.slice(open[0].length).includes("`"))) {
        const closeRe = new RegExp(`^[ \\t]{0,3}${open[1][0]}{${open[1].length},}[ \\t]*$`);
        let cursor = nextPos;
        while (cursor < src.length) {
          const nextNl = src.indexOf("\n", cursor);
          const curLine = src.slice(cursor, nextNl === -1 ? src.length : nextNl);
          cursor = nextNl === -1 ? src.length : nextNl + 1;
          if (closeRe.test(curLine)) break;
        }
        const seg = src.slice(i, cursor);
        masked += blankNonNewlines(seg);
        noComments += seg;
        prevBlank = false;
        inIndented = false;
        i = cursor;
        continue;
      }

      if ((prevBlank || inIndented) && /^(?: {4}|\t)/.test(line)) {
        const seg = src.slice(i, nextPos);
        masked += blankNonNewlines(seg);
        noComments += seg;
        prevBlank = false;
        inIndented = true;
        i = nextPos;
        continue;
      }
      prevBlank = false;
      inIndented = false;
    }

    if (src.startsWith("<!--", i)) {
      const close = src.indexOf("-->", i + 2);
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
      const closeEnd = findMatchingBackticks(src, runEnd, runEnd - i);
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
