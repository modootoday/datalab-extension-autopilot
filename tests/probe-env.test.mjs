import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  KR_ROOT_NAME,
  detectAiClients,
  detectCloudSync,
  meetsBuilderNodeVersion,
  meetsMinNodeVersion,
  probeCjkFont,
  probeImageMagick,
  resolveRecommendedWorkspace,
  runProbe,
} from "../skills/blog-autopilot-builder/scripts/probe-env.mjs";

describe("probe-env cloud avoidance, Windows convert guard, and host detection", () => {
  it("detects cloud paths including macOS iCloud Documents and Windows UTF-8 registry fallback", () => {
    assert.equal(detectCloudSync("C:\\Users\\a\\OneDrive\\Documents").synced, true);
    assert.equal(detectCloudSync("/home/a/Documents/데이터랩툴즈").synced, false);

    const macICloud = resolveRecommendedWorkspace({
      platform: "darwin",
      home: "/Users/alice",
      env: {},
      exists: (p) => p.includes("com~apple~CloudDocs"),
    });
    assert.equal(macICloud.cloudAvoided, true);
    assert.equal(macICloud.cloudProvider, "icloud-documents");
    assert.equal(macICloud.workspaceRoot, `/Users/alice/${KR_ROOT_NAME}`);

    const winLocalDocs = resolveRecommendedWorkspace({
      platform: "win32",
      home: "C:\\Users\\alice",
      env: { OneDrive: "C:\\Users\\alice\\OneDrive" },
      winDocuments: "C:\\Users\\alice\\Documents",
    });
    assert.equal(winLocalDocs.cloudAvoided, false);

    let sawUtf8Cmd = false;
    const winFallbackKorean = resolveRecommendedWorkspace({
      platform: "win32",
      home: "C:\\Users\\홍길동",
      env: {},
      hasDDrive: true,
      run: (cmd, args, opts) => {
        if (cmd === "powershell") return { ok: false, out: "" };
        if (cmd === "cmd.exe" && args[0]?.includes("chcp 65001") && opts?.verbatim) {
          sawUtf8Cmd = true;
          return { ok: true, out: "    Personal    REG_EXPAND_SZ    %USERPROFILE%\\OneDrive\\문서" };
        }
        return { ok: false, out: "" };
      },
    });
    assert.equal(sawUtf8Cmd, true);
    assert.equal(winFallbackKorean.cloudAvoided, true);
    assert.match(winFallbackKorean.workspaceRoot, new RegExp(`^D:\\\\${KR_ROOT_NAME}$`));
  });

  it("blocks Windows System32 convert.exe and requires true Korean font via fc-list on Linux", () => {
    const blocked = probeImageMagick(
      (cmd) => (cmd === "convert" ? { ok: true, out: "Invalid Parameter" } : { ok: false, out: "" }),
      "win32",
    );
    assert.equal(blocked.available, false);
    assert.equal(blocked.blockedWindowsConvert, true);

    assert.equal(probeCjkFont({ platform: "win32", exists: (p) => p.endsWith("malgun.ttf") }), true);
    assert.equal(
      probeCjkFont({
        platform: "linux",
        run: (cmd) => (cmd === "fc-list" ? { ok: true, out: "" } : { ok: true, out: "DejaVuSans.ttf" }),
      }),
      false,
    );
    assert.equal(
      probeCjkFont({
        platform: "linux",
        run: (cmd) => (cmd === "fc-list" ? { ok: true, out: "/usr/share/fonts/NotoSansCJK-Regular.ttc: Noto Sans CJK KR" } : { ok: false, out: "" }),
      }),
      true,
    );

    const noFont = runProbe({
      platform: "linux",
      home: "/home/dev",
      env: {},
      exists: () => false,
      listDir: () => [],
      run: (cmd) => (cmd === "fc-list" ? { ok: true, out: "" } : { ok: true, out: "ImageMagick 7.1" }),
    });
    assert.equal(noFont.media.cjkFont, false);
    assert.equal(noFont.media.p0Ready, false);
  });

  it("detects Windows ChatGPT Desktop via MSIX package name and validates Node versions", () => {
    const noChatgpt = detectAiClients({
      platform: "win32",
      home: "C:\\Users\\dev",
      env: {},
      exists: (p) => p.includes("Packages") || p.includes("OpenAI"),
      listDir: () => ["Microsoft.WindowsTerminal_8wekyb3d8bbwe"],
    });
    assert.equal(noChatgpt.chatgptDesktop, false);

    const withChatgpt = detectAiClients({
      platform: "win32",
      home: "C:\\Users\\dev",
      env: {},
      exists: () => false,
      listDir: () => ["OpenAI.ChatGPT-Desktop_2p2nqsd0c76g0"],
    });
    assert.equal(withChatgpt.chatgptDesktop, true);

    const withUnifiedCodexApp = detectAiClients({
      platform: "win32",
      home: "C:\\Users\\dev",
      env: {},
      exists: () => false,
      listDir: () => ["OpenAI.Codex_2p2nqsd0c76g0"],
    });
    assert.equal(withUnifiedCodexApp.chatgptDesktop, true);

    const runtimeOnly = detectAiClients({
      platform: "win32",
      home: "C:\\Users\\dev",
      env: {},
      exists: () => false,
      listDir: () => ["OpenAI.CodexPrimaryRuntime.v26-1123-915-0_3k8sg7r9htsxt"],
    });
    assert.equal(runtimeOnly.chatgptDesktop, false);

    const sandboxedBins = runProbe({
      platform: "win32",
      home: "C:\\Users\\dev",
      env: { PATH: "C:\\Tools\\Git\\cmd;C:\\Tools\\Media" },
      winDocuments: "C:\\Users\\dev\\Documents",
      exists: (p) =>
        [
          "C:\\Tools\\Git\\cmd\\git.exe",
          "C:\\Tools\\Media\\ffmpeg.exe",
          "C:\\Tools\\Media\\ffprobe.exe",
          "C:\\Tools\\Media\\magick.exe",
          "C:\\Windows\\Fonts\\malgun.ttf",
        ].includes(p),
      listDir: () => [],
      run: () => ({ ok: false, out: "", blocked: true }),
    });
    assert.equal(sandboxedBins.git.available, true);
    assert.equal(sandboxedBins.media.p0Ready, true);
    assert.equal(sandboxedBins.media.imageMagick.bin, "magick");

    assert.equal(meetsMinNodeVersion("v20.10.9"), false);
    assert.equal(meetsMinNodeVersion("v20.11.0"), true);
    assert.equal(meetsMinNodeVersion("v22-pre"), true);
    assert.equal(meetsBuilderNodeVersion("v20.11.0"), false);
    assert.equal(meetsBuilderNodeVersion("v22.0.0"), true);
    assert.equal(meetsBuilderNodeVersion("v22-pre"), true);
    assert.equal(meetsBuilderNodeVersion("not-a-version"), false);
  });
});
