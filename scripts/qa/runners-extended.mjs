import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { assertQaDraftTitle } from "./ledger.mjs";

const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".mp3": "audio/mpeg", ".txt": "text/plain; charset=utf-8",
};

function hasBinary(cmd, verArg = "-version") {
  const res = spawnSync(cmd, [verArg], { encoding: "utf8" });
  return res.status === 0;
}

export const EXTENDED_RUNNERS = {
  "local-media-binaries"(_rootDir, runDir) {
    if (!hasBinary("magick") || !hasBinary("ffprobe") || !hasBinary("ffmpeg")) {
      return { status: "SKIPPED_ENV_UNAVAILABLE", pass: false, command: "probe ffmpeg/ffprobe/magick", observedOutput: "local media binary unavailable on PATH" };
    }
    const img = join(runDir, "media-check.jpg");
    execFileSync("magick", ["-size", "64x64", "xc:#336699", "-strip", img], { stdio: "pipe" });
    const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", img], { encoding: "utf8" }));
    assert.equal(probe.streams?.[0]?.width, 64);
    assert.equal(probe.streams?.[0]?.height, 64);
    return { status: "VERIFIED", pass: true, command: "magick -strip + ffprobe 64x64", observedOutput: probe.streams[0] };
  },

  async "local-site-http"(rootDir, runDir) {
    const siteOut = join(runDir, "_site");
    if (!existsSync(siteOut)) {
      const { CONTRACT_CI_RUNNERS } = await import("./runners-contracts.mjs");
      CONTRACT_CI_RUNNERS["ci-site-static-csp"](rootDir, runDir);
    }
    const srv = http.createServer((req, res) => {
      const rel = decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/+/, "") || "index.html";
      const target = join(siteOut, rel);
      if (!existsSync(target) || statSync(target).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { "Content-Type": MIME[extname(target)] || "application/octet-stream" });
      res.end(readFileSync(target));
    });
    try {
      await new Promise((r) => srv.listen(0, "127.0.0.1", r));
      const { port } = srv.address();
      const files = [];
      const walk = (d) => {
        for (const e of readdirSync(d, { withFileTypes: true })) {
          const p = join(d, e.name);
          if (e.isDirectory()) walk(p);
          else files.push(p.slice(siteOut.length + 1).replace(/\\/g, "/"));
        }
      };
      walk(siteOut);
      for (const rel of files) {
        const code = await new Promise((resolve, reject) => {
          http.get({ hostname: "127.0.0.1", port, path: "/" + rel }, (r) => { r.resume(); r.on("end", () => resolve(r.statusCode)); }).on("error", reject);
        });
        assert.equal(code, 200, `GET /${rel} returned ${code}`);
      }
      return { status: "VERIFIED", pass: true, command: "127.0.0.1 HTTP GET _site/*", observedOutput: { ok200Count: files.length } };
    } finally {
      srv.close();
    }
  },

  "live-whale-safety-guard"(_rootDir, _runDir, opts) {
    assert.equal(assertQaDraftTitle("[QA 테스트] 샘플"), true);
    assert.throws(() => assertQaDraftTitle("서울식물원 겨울 나들이"), /SAFETY_ABORT/);
    if (!opts?.allowLiveWhale) {
      return { status: "SKIPPED_ENV_UNAVAILABLE", pass: false, command: "assertQaDraftTitle guard (--allow-live-whale omitted)", observedOutput: "live Whale MCP probe not requested" };
    }
    return { status: "SKIPPED_ENV_UNAVAILABLE", pass: false, command: "live-whale-safety-guard", observedOutput: "use isolated external Whale MCP harness for interactive browser writes" };
  },
};
