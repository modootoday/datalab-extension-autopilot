# Cross-OS Environment, Safety, Locks & GUI Guardrails

## 1. 10-Point Environment Setup (`src/cli/doctor.ts`)
1. `runtime+git+net`: `Node >=20.11`, `npm`, `Git`, optional `Python >=3.10` (`winget install OpenJS.NodeJS.LTS Git.Git` / `brew install node git` + `/opt/homebrew/bin` + `xcode-select --install` / `apt install nodejs npm git`). Probe Windows `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`, registry `PATH` reload, `HTTP_PROXY`/`HTTPS_PROXY`/`NODE_EXTRA_CA_CERTS`, and loopback HTTP.
2. `browser`: Detect Chrome/Edge/Naver Whale + profile directories (guide profile separation for multi-account).
3. `p0-media+cjk`: `FFmpeg`, `ffprobe`, `ImageMagick` (`winget install Gyan.FFmpeg ImageMagick.ImageMagick` / `brew` / `apt` + `fonts-noto-cjk`). `magick-resolver.ts`: prefer `magick`; allow IM v6 `convert` ONLY if `-version` contains `ImageMagick` (hard-block Windows `System32\convert.exe`). Check `HEIC` (`libheif`); verify bundled OFL font in `$P/assets/fonts/` or OS CJK font (`Malgun Gothic` / `AppleSDGothicNeo` / `fc-match :lang=ko`).
4. `datalab-ext`: Chromium extension `https://app.datalab.tools` + Naver login + open sidepanel.
5. `datalab-mcp`: `npx -y @modootoday/datalab-extension-mcp install` (or `npm i -g`), toggle MCP ON, `127.0.0.1` + `stdio` (no Naver credentials stored). **Mandatory Notice**: without Auto-Approve Pass (**1 seat from 3,300 KRW/mo**, purchased in **Datalab Tools Helper extension Settings page**), approval popups stall unattended runs.
6. `modoo-skills(opt)`: Inspect `https://skills.modoo.today` or connected skills MCP; if unlinked run `L0-local-baseline` (`LOCAL_BASELINE_READY`; bind SHA-256 later via `npm run skills:sync`).
7. `workspace-root`: `workspace-locator.ts` enforces single `$W` + cloud avoidance + Desktop shortcut; `path-unicode.ts` handles APFS NFD->NFC + relative `cwd` + `os.tmpdir()/datalab-stage/` ASCII staging.
8. `specfold`: `npm i -D @modootoday/specfold` -> `npx spec --help` & `npx spec init --write` -> conform `spec.toml` -> `npx spec check` 0 errors.
9. `git+rollback`: `git init` in `$P`, `precomposeunicode=true`, `quotepath=false`, `eol=lf`, `.gitignore`, `secret-scan.ts`, `ROLLBACK_GUIDE.md`, `rollback:safe`, tag `v0.1.0-plugin`.
10. `google+office`: (1) Native Google connector/MCP -> (2) User OAuth `googleapis`/installed official CLI (never scan/commit tokens) -> (3) Zero-config Cross-OS `.xlsx/.docx/.ods/.odt` + UTF-8 BOM CSV.

## 2. Permanent Denials, 2-Tier Exclusive Locks & T3 GUI
- **PERMANENT AI DENY**: Blog publish, scheduled publish, post delete, comment/neighbor/like auto-submit, YouTube/SNS public upload, ad spend/checkout, Google delete/wipe/broad share, fabricated 1st-person visit/purchase/sensory memory, hidden KFTC sponsorship, statutory YMYL claims, committing secrets/cookies (`NID_AUT`/`NID_SES`)/personal paths.
- **2-Tier Exclusive Locks (`O_CREAT|O_EXCL`)**:
  - `T1 Host Mutex` (`$W/.runtime/host-smarteditor.lock.json`, `host-editor-mutex.ts`, `ttlMs: 120_000`, `pid`, `heartbeatAt`): hard-block >=2 concurrent SmartEditor tabs (`HOST_MULTI_EDITOR_BLOCKED`); collapse extra tabs before entry; stale recovery ONLY if PID dead AND tab/editor reconciled.
  - `T2 Blog Lock` (`$W/profiles/<blogId>/runtime/controller.lock.json`): `{runId,lease,sessionId,blogId,browserId,tabId,expectedRevision}`, pre-write intent to `runs/<runId>/pending-ops.json`, 5m/10m heartbeat, 3h+reconcile recovery.
- **Publish Cadence (`publish-cadence-advisor.ts`)**: Guide human manual publish `>=15-30m+` irregular intervals (`lastPublishAt`, `recommendedNextPublishAt`, `SAFE|WARN_UNDER_15M`).
- **T3 Consented GUI (`gui-operator.ts`)**: Never bypass connectors/`$DL` (`DATALAB_MCP_FIRST_VIOLATION`). Prefer installed GUI connector; else Windows (PowerShell + clipboard+`Ctrl+V` IME-safe), macOS (`osascript`+`pbcopy`+`Cmd+V`, check TCC first -> `HUMAN_HANDOFF`), Linux (X11 `xdotool`+`xclip`; WSL2 checks Win host MCP bridge first; Wayland/headless/WSL2 -> `HUMAN_HANDOFF`). Immediate halt on user takeover; NEVER automate UAC/sudo/CAPTCHA/login/2FA/payment.
