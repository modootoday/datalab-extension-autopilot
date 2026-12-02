import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * True when `targetPath` resolves strictly inside (or equal to) `rootDir`,
 * rejecting cross-drive Windows paths and `..` traversal.
 * @param {string} rootDir
 * @param {string} targetPath
 * @returns {boolean}
 */
export function isPathInside(rootDir, targetPath) {
  const root = resolve(rootDir);
  const abs = resolve(targetPath);
  const rel = relative(root, abs).replace(/\\/g, "/");
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel) && !/^[A-Za-z]:/.test(rel));
}

/**
 * True when both `rootDir` and `targetPath` exist and `realpathSync(targetPath)`
 * stays inside `realpathSync(rootDir)` (blocks symlink and Windows junction escapes).
 * @param {string} rootDir
 * @param {string} targetPath
 * @returns {boolean}
 */
export function isRealPathInside(rootDir, targetPath) {
  try {
    return isPathInside(realpathSync(rootDir), realpathSync(targetPath));
  } catch {
    return false;
  }
}

/**
 * True when `absPath` exists as a regular non-symlink file.
 * @param {string} absPath
 * @returns {boolean}
 */
export function isRegularFile(absPath) {
  try {
    return lstatSync(absPath).isFile();
  } catch {
    return false;
  }
}

/**
 * Known text file check so NUL-byte smuggling in code/doc files never bypasses scanners.
 * @param {string} relPath
 * @returns {boolean}
 */
export function isKnownTextPath(relPath) {
  const base = relPath.split("/").pop() ?? "";
  if (["CODEOWNERS", "LICENSE", ".gitignore", ".gitattributes", ".editorconfig"].includes(base)) return true;
  if (base.startsWith(".env")) return true;
  return /\.(mjs|js|ts|json|md|yml|yaml|toml|sh|ps1|svg|txt|css|html|xml|csv)$/i.test(base);
}

/**
 * Resolve repository root relative to a module inside scripts/.
 * @param {string} metaUrl
 * @param {number} upLevels
 * @returns {string}
 */
export function repoRootFrom(metaUrl, upLevels = 1) {
  let dir = dirname(fileURLToPath(metaUrl));
  for (let i = 0; i < upLevels; i += 1) {
    dir = dirname(dir);
  }
  return dir;
}

/**
 * True when the given ES module URL is the active CLI entrypoint.
 * @param {string} metaUrl
 * @returns {boolean}
 */
export function isDirectRun(metaUrl) {
  if (!process.argv[1]) return false;
  return resolve(process.argv[1]) === resolve(fileURLToPath(metaUrl));
}

/**
 * Read UTF-8 text normalizing CRLF to LF for deterministic checks.
 * @param {string} filePath
 * @returns {string}
 */
export function readText(filePath) {
  return readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
}

/**
 * Read and parse a JSON file.
 * @param {string} filePath
 * @returns {any}
 */
export function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8"));
}

/**
 * Write JSON formatted with 2 spaces and trailing LF.
 * @param {string} filePath
 * @param {unknown} data
 */
export function writeJson(filePath, data) {
  writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

/**
 * Recursively collect files matching a predicate, skipping ignored dirs.
 * @param {string} dir
 * @param {(absPath: string, relPath: string) => boolean} [predicate]
 * @param {string} [baseDir]
 * @returns {string[]}
 */
export function walkFiles(dir, predicate = () => true, baseDir = dir) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "dist") {
      continue;
    }
    const abs = join(dir, entry.name);
    const rel = relative(baseDir, abs).replace(/\\/g, "/");
    if (entry.isDirectory()) {
      results.push(...walkFiles(abs, predicate, baseDir));
    } else if (entry.isFile() && predicate(abs, rel)) {
      results.push(abs);
    }
  }
  return results;
}

/**
 * Count LF-normalized lines in a text file.
 * @param {string} filePath
 * @returns {number}
 */
export function countLines(filePath) {
  const text = readText(filePath);
  if (text.length === 0) return 0;
  return text.endsWith("\n") ? text.split("\n").length - 1 : text.split("\n").length;
}

/**
 * Byte size on disk (UTF-8).
 * @param {string} filePath
 * @returns {number}
 */
export function byteSize(filePath) {
  return statSync(filePath).size;
}

/**
 * Estimate CJK-weighted token count per governance formula:
 * ceil(asciiBytes / 4 + nonAsciiChars * 1.3).
 * @param {string} text
 * @returns {number}
 */
export function estimateCjkTokens(text) {
  let asciiBytes = 0;
  let nonAsciiChars = 0;
  for (const ch of text) {
    if (ch.codePointAt(0) <= 0x7f) asciiBytes += 1;
    else nonAsciiChars += 1;
  }
  return Math.ceil(asciiBytes / 4 + nonAsciiChars * 1.3);
}

/**
 * Recursively find any symbolic links under a directory (skipping .git/node_modules).
 * @param {string} dir
 * @param {string} [baseDir]
 * @returns {string[]}
 */
export function findSymlinks(dir, baseDir = dir) {
  if (!existsSync(dir)) return [];
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "dist") continue;
    const abs = join(dir, entry.name);
    const rel = relative(baseDir, abs).replace(/\\/g, "/");
    if (entry.isSymbolicLink()) found.push(rel);
    else if (entry.isDirectory()) found.push(...findSymlinks(abs, baseDir));
  }
  return found;
}

export { parseFrontmatter } from "./frontmatter.mjs";
