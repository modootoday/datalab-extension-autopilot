import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";
import {
  CUES,
  FX_CLIPS,
  PALETTES,
  SLIDES,
  cueAtProgress,
  cueStartMs,
  formatTimeMs,
  totalDurationMs,
} from "../site/assets/js/hero-data.js";

const ROOT = resolve(import.meta.dirname, "..");

test("hero-data slides, cues, palettes, and timing helpers are consistent", () => {
  assert.ok(SLIDES.length >= 6 && SLIDES.length <= 8);
  assert.ok(CUES.length >= 12 && CUES.length <= 16);
  assert.equal(SLIDES.length, 7);
  assert.equal(CUES.length, 14);
  assert.ok(PALETTES.light && PALETTES.dark);

  const total = totalDurationMs();
  assert.ok(total > 60000);
  assert.equal(cueStartMs(0), 0);
  assert.equal(cueAtProgress(0), 0);
  assert.equal(cueAtProgress(1), CUES.length - 1);
  assert.match(formatTimeMs(total), /^\d{2}:\d{2}$/);

  const jargonRe = /\b(?:bootstrap-state|Phase\s*[0-6]|Confirm\s*[1-3]|Specfold|SRP|SemVer)\b/i;
  for (const slide of SLIDES) {
    assert.ok(!jargonRe.test(`${slide.kicker} ${slide.headline} ${slide.summary}`), `jargon in slide ${slide.id}`);
  }
  for (const cue of CUES) {
    assert.ok(cue.slideIndex >= 0 && cue.slideIndex < SLIDES.length);
    assert.ok(cue.fallbackMs >= 3000 && cue.fallbackMs <= 20000);
    assert.ok(!jargonRe.test(cue.text), `jargon in ${cue.id}`);
  }
});

test("hero-tts-script.ko.json maps 1:1 and uses pure Hangul phonetic speech without ASCII letters or digits", () => {
  const entries = JSON.parse(readFileSync(join(ROOT, "scripts", "hero-tts-script.ko.json"), "utf8"));
  const expectedIds = [...CUES.map((c) => c.id), "fx_manual", "fx_autopilot"];
  assert.deepEqual(entries.map((e) => e.id), expectedIds);
  for (const entry of entries) {
    assert.equal(typeof entry.speech, "string");
    assert.ok(entry.speech.trim().length > 5, `empty speech for ${entry.id}`);
    assert.equal(/[A-Za-z0-9]/.test(entry.speech), false, `raw ASCII letter/digit in speech for ${entry.id}: ${entry.speech}`);
  }
});

test("offline Neural TTS clips and transparent logos exist within expected sizes", () => {
  for (const name of ["logo-light.svg", "logo-dark.svg"]) {
    const abs = join(ROOT, "site", "assets", name);
    assert.ok(existsSync(abs), `missing ${name}`);
    const svg = readFileSync(abs, "utf8");
    assert.ok(!svg.includes("<rect"), `${name} must have transparent background`);
  }

  const audioDir = join(ROOT, "site", "assets", "audio", "hero", "ko");
  for (const file of [...CUES.map((c) => c.file), FX_CLIPS.manual, FX_CLIPS.autopilot]) {
    const abs = join(audioDir, file);
    assert.ok(existsSync(abs), `missing audio clip ${file}`);
    const size = statSync(abs).size;
    assert.ok(size >= 8000 && size <= 100000, `${file} unexpected size: ${size}B`);
  }
});

test("site/index.html and hero JS avoid emojis/symbol glyphs, use official 헬퍼 name, and keep Strict CSP", () => {
  const html = readFileSync(join(ROOT, "site", "index.html"), "utf8");
  const scriptJson = readFileSync(join(ROOT, "scripts", "hero-tts-script.ko.json"), "utf8");
  const heroDataJs = readFileSync(join(ROOT, "site", "assets", "js", "hero-data.js"), "utf8");
  const glyphRe = /[\p{Extended_Pictographic}\u2190-\u21FF\u2600-\u27BF]/u;

  assert.equal(glyphRe.test(html.replaceAll("©", "")), false, "emoji or symbol glyph found in site/index.html");
  for (const jsFile of readdirSync(join(ROOT, "site", "assets", "js")).filter((f) => f.endsWith(".js"))) {
    const src = readFileSync(join(ROOT, "site", "assets", "js", jsFile), "utf8");
    assert.equal(glyphRe.test(src), false, `emoji or symbol glyph found in site/assets/js/${jsFile}`);
  }

  for (const [label, txt] of [["site/index.html", html], ["hero-data.js", heroDataJs], ["hero-tts-script.ko.json", scriptJson]]) {
    assert.equal(txt.includes("데이터랩툴즈 도우미"), false, `old name found in ${label}`);
    assert.equal(txt.includes("데이터랩툴즈 헬퍼"), true, `missing official 헬퍼 name in ${label}`);
  }

  assert.ok(html.includes('<header class="top-bar">'));
  assert.ok(html.includes('id="hero-stage"'));
  const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const [, attrs, body] of scriptTags) {
    if (!/type=["']application\/ld\+json["']/i.test(attrs)) {
      assert.ok(/\bsrc=["'][^"']+["']/i.test(attrs), `inline executable <script> forbidden: ${attrs}`);
      assert.equal(body.trim(), "", "script with src must have empty body");
    }
  }
  assert.equal(/\sstyle\s*=/i.test(html), false, "inline style= attribute forbidden");
  assert.equal(/\son[a-z]+\s*=/i.test(html), false, "inline on* event handler forbidden");
});
