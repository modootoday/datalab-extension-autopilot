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
import { probeBrowserBinary, probeBrowserProfiles, readSavedWorkspacePointer } from "../skills/blog-autopilot-builder/scripts/lib/probe-helpers.mjs";

describe("probe-env cloud avoidance, Windows convert guard, and host detection", () => {
  it("detects cloud paths (incl. Korean My Drive), unwritable D:, macOS iCloud, and Win UTF-8 fallback", () => {
    assert.equal(detectCloudSync("C:\\Users\\a\\OneDrive\\Documents").synced, true);
    assert.equal(detectCloudSync("G:\\내 드라이브\\Documents").synced, true);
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

    const winReadOnlyD = resolveRecommendedWorkspace({
      platform: "win32",
      home: "C:\\Users\\alice",
      env: { OneDrive: "C:\\Users\\alice\\OneDrive" },
      winDocuments: "C:\\Users\\alice\\OneDrive\\Documents",
      exists: (p) => p === "D:\\",
      isWritable: () => false,
    });
    assert.equal(winReadOnlyD.cloudAvoided, true);
    assert.equal(winReadOnlyD.workspaceRoot, `C:\\Users\\alice\\${KR_ROOT_NAME}`);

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

  it("blocks Windows System32 convert.exe without false positives and handles Linux font sandbox fallback", () => {
    const blocked = probeImageMagick(
      (cmd) => (cmd === "convert" ? { ok: true, out: "Invalid Parameter" } : { ok: false, out: "" }),
      "win32",
    );
    assert.equal(blocked.available, false);
    assert.equal(blocked.blockedWindowsConvert, true);

    const missingOnly = probeImageMagick(() => ({ ok: false, out: "" }), "win32");
    assert.equal(missingOnly.available, false);
    assert.equal(missingOnly.blockedWindowsConvert, false);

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
        exists: (p) => p === "/usr/share/fonts/opentype/noto",
        run: () => ({ ok: false, out: "", blocked: true }),
      }),
      true,
    );
  });

  it("detects AI clients, headless CLI runners, desktop-only warnings, sandboxed PATH, and saved $W pointer", () => {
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

    const desktopOnly = runProbe({
      platform: "win32",
      home: "C:\\Users\\p1",
      env: { APPDATA: "C:\\Users\\p1\\AppData\\Roaming", PATH: "" },
      winDocuments: "C:\\Users\\p1\\Documents",
      exists: (p) => p === "C:\\Users\\p1\\AppData\\Roaming\\Claude",
      listDir: () => [],
      run: () => ({ ok: false, out: "" }),
    });
    assert.equal(desktopOnly.headless.headlessCapable, false);
    assert.equal(desktopOnly.headless.recommendedRunner, "desktop-manual-only");
    assert.equal(desktopOnly.headless.desktopOnlyWarning, true);

    const sandboxed = runProbe({
      platform: "win32",
      home: "C:\\Users\\dev",
      env: { PATH: "C:\\Tools\\Git\\cmd;C:\\Tools\\Media;C:\\Tools\\CLI" },
      winDocuments: "C:\\Users\\dev\\Documents",
      exists: (p) =>
        [
          "C:\\Tools\\Git\\cmd\\git.exe",
          "C:\\Tools\\Media\\ffmpeg.exe",
          "C:\\Tools\\Media\\ffprobe.exe",
          "C:\\Tools\\Media\\magick.exe",
          "C:\\Tools\\CLI\\codex.cmd",
          "C:\\Windows\\Fonts\\malgun.ttf",
          "C:\\Users\\dev\\.datalab-autopilot-workspace.json",
          "E:\\CustomAutopilot",
        ].includes(p),
      readText: () => JSON.stringify({ workspaceRoot: "E:\\CustomAutopilot", updatedAt: "2026-12-03T00:00:00Z" }),
      listDir: () => [],
      run: () => ({ ok: false, out: "", blocked: true }),
    });
    assert.equal(sandboxed.schema, "blog-autopilot-probe-v2");
    assert.equal(sandboxed.sandboxRestricted, true);
    assert.equal(sandboxed.git.available, true);
    assert.equal(sandboxed.media.p0Ready, true);
    assert.equal(sandboxed.headless.headlessCapable, true);
    assert.equal(sandboxed.headless.recommendedRunner, "codex-cli");
    assert.equal(sandboxed.savedWorkspacePointer?.workspaceRoot, "E:\\CustomAutopilot");

    // P0-2 & P2-9 regressions: agy folder != agy CLI, stale $W pointer ignored, Whale paths, legacy collision, browser profiles
    const agyFolderOnly = runProbe({
      platform: "darwin",
      home: "/Users/agy",
      env: { PATH: "" },
      exists: (p) => [
        "/Users/agy/.gemini/antigravity",
        "/Users/agy/.gemini/antigravity/plugins/datalab-blog-autopilot",
        "/Users/agy/.datalab-autopilot-workspace.json",
      ].includes(p),
      readText: () => JSON.stringify({ workspaceRoot: "/Users/agy/MissingWorkspace" }),
      listDir: () => [],
      run: () => ({ ok: false, out: "" }),
    });
    assert.equal(agyFolderOnly.aiClients.antigravity, true);
    assert.equal(agyFolderOnly.headless.runners.agyCli, false);
    assert.equal(agyFolderOnly.headless.recommendedRunner, "desktop-manual-only");
    assert.equal(agyFolderOnly.headless.desktopOnlyWarning, true);
    assert.equal(agyFolderOnly.savedWorkspacePointer, null);
    assert.equal(agyFolderOnly.collisions.antigravityTargetPluginExists, true);
    assert.equal(agyFolderOnly.collisions.antigravityLegacyPluginExists, true);

    assert.equal(
      probeBrowserBinary("win32", {}, (p) => p === "C:\\Program Files (x86)\\Naver\\Naver Whale\\Application\\whale.exe"),
      "C:\\Program Files (x86)\\Naver\\Naver Whale\\Application\\whale.exe",
    );
    assert.equal(probeBrowserBinary("linux", {}, (p) => p === "/opt/naver/whale/whale"), "/opt/naver/whale/whale");
    assert.equal(
      readSavedWorkspacePointer("/h", "linux", { exists: (p) => p === "/h/.datalab-autopilot-workspace.json", readText: () => '{"workspaceRoot":"/gone"}' }),
      null,
    );
    const profiles = probeBrowserProfiles(
      "win32",
      "C:\\Users\\p2",
      { LOCALAPPDATA: "C:\\Users\\p2\\AppData\\Local" },
      (p) =>
        [
          "C:\\Users\\p2\\AppData\\Local\\Google\\Chrome\\User Data",
          "C:\\Users\\p2\\AppData\\Local\\Naver\\Naver Whale\\User Data",
          "C:\\Program Files\\Naver\\Naver Whale\\Application\\whale.exe",
          "C:\\Users\\p2\\AppData\\Local\\Naver\\Naver Whale\\User Data\\Profile 1\\Extensions\\ldoknfkedngbdfgdkeicojmhnojgpdcb",
          "C:\\Users\\p2\\AppData\\Local\\Naver\\Naver Whale\\User Data\\Profile 2\\Extensions\\ldoknfkedngbdfgdkeicojmhnojgpdcb",
        ].includes(p),
      () => ["Default", "Profile 1", "Profile 2", "System Profile"],
    );
    assert.deepEqual(profiles, [
      { browser: "chrome", binary: null, userDataDir: "C:\\Users\\p2\\AppData\\Local\\Google\\Chrome\\User Data", profiles: ["Default", "Profile 1", "Profile 2"], helperProfiles: [] },
      { browser: "whale", binary: "C:\\Program Files\\Naver\\Naver Whale\\Application\\whale.exe", userDataDir: "C:\\Users\\p2\\AppData\\Local\\Naver\\Naver Whale\\User Data", profiles: ["Default", "Profile 1", "Profile 2"], helperProfiles: ["Profile 1", "Profile 2"] },
    ]);

    assert.equal(meetsMinNodeVersion("v20.10.9"), false);
    assert.equal(meetsMinNodeVersion("v20.11.0"), true);
    assert.equal(meetsBuilderNodeVersion("v20.11.0"), false);
    assert.equal(meetsBuilderNodeVersion("v22.0.0"), true);
  });
});
