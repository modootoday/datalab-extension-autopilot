/**
 * Parse minimal YAML frontmatter supporting scalar keys, nested maps,
 * quoted inline arrays (`["a, b", "c"]`), and dashed list items (`- value`).
 * @param {string} text
 * @returns {{ data: Record<string, any>, body: string } | null}
 */
export function parseFrontmatter(text) {
  if (typeof text !== "string") return null;
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const openMatch = /^---[ \t]*\n/.exec(normalized);
  if (!openMatch) return null;
  const openLen = openMatch[0].length;
  const endMatch = /\n---[ \t]*(?:\n|$)/.exec(normalized.slice(openLen - 1));
  if (!endMatch) return null;
  const end = openLen - 1 + endMatch.index;
  const raw = normalized.slice(openLen, Math.max(openLen, end));
  const body = normalized.slice(end + endMatch[0].length);
  const data = {};
  let section = null;
  let listKey = null;
  let subMap = null;
  let subListKey = null;

  for (const line of raw.split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const indent = line.match(/^ */)[0].length;
    const trimmed = line.trim();

    if (indent === 0) {
      section = null;
      listKey = null;
      subMap = null;
      subListKey = null;
      const m = trimmed.match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/);
      if (!m) continue;
      const [, key, val = ""] = m;
      if (val === "") {
        data[key] = {};
        section = key;
      } else {
        data[key] = parseScalar(val);
      }
      continue;
    }

    if (indent === 2 && section) {
      subMap = null;
      subListKey = null;
      if (trimmed.startsWith("- ")) {
        if (!Array.isArray(data[section])) data[section] = [];
        data[section].push(parseScalar(trimmed.slice(2)));
        continue;
      }
      const m = trimmed.match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/);
      if (!m) continue;
      const [, key, val = ""] = m;
      if (val === "") {
        data[section][key] = [];
        listKey = key;
      } else {
        data[section][key] = parseScalar(val);
        listKey = null;
      }
      continue;
    }

    if (indent === 4 && section && listKey) {
      subListKey = null;
      if (trimmed.startsWith("- ")) {
        if (!Array.isArray(data[section][listKey])) data[section][listKey] = [];
        data[section][listKey].push(parseScalar(trimmed.slice(2)));
      } else {
        const m = trimmed.match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/);
        if (!m) continue;
        if (Array.isArray(data[section][listKey])) data[section][listKey] = {};
        subMap = data[section][listKey];
        if ((m[2] ?? "") === "") {
          subMap[m[1]] = [];
          subListKey = m[1];
        } else {
          subMap[m[1]] = parseScalar(m[2]);
        }
      }
      continue;
    }

    if (indent >= 6 && subMap && subListKey && trimmed.startsWith("- ")) {
      subMap[subListKey].push(parseScalar(trimmed.slice(2)));
    }
  }
  return { data, body };
}

function parseScalar(raw) {
  const v = raw.trim();
  if (v.startsWith("[") && v.endsWith("]")) {
    const inner = v.slice(1, -1).trim();
    if (!inner) return [];
    const items = [];
    let buf = "";
    let quote = null;
    for (const ch of inner) {
      if ((ch === '"' || ch === "'") && !quote) quote = ch;
      else if (ch === quote) quote = null;
      else if (ch === "," && !quote) {
        items.push(stripQuotes(buf.trim()));
        buf = "";
        continue;
      }
      buf += ch;
    }
    if (buf.trim()) items.push(stripQuotes(buf.trim()));
    return items;
  }
  return stripQuotes(v);
}

function stripQuotes(v) {
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}
