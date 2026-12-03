# Day-0 -> Day-365 Lifecycle, Headless Runner, Multi-Client Auto-Install & Dual MCP

Canonical schemas: [headless-runner.schema.json](../schemas/headless-runner.schema.json), [governance.schema.json](../schemas/governance.schema.json), [locks.schema.json](../schemas/locks.schema.json).

## 1. Headless Scheduled Runner Contract (`cycle-runner.ts` + `$W/.runtime/headless-runner.json`)
- **Runner Matrix (probed at Phase 0 via `probe-env.mjs` -> persisted in `$W/.runtime/headless-runner.json`)**:
  - `claude-cli`: `claude -p "<prompt>" --mcp-config "<mcpCfg>" --max-turns <N> --output-format json` (subscription session or `ANTHROPIC_API_KEY`; full native `PreToolUse`).
  - `codex-cli`: `codex exec --ephemeral -s workspace-write --add-dir "<W>" -` (OAuth session or `OPENAI_API_KEY`; requires `/hooks` trust for Tier-A enforcement).
  - `agy-automation`: AGY scheduled sidecar automation (isolated run per cycle, native `PreToolUse`).
  - `gemini-cli`: `gemini -p "<prompt>"` (Tier-B host -> must run via `$MCP` proxy mode or `read_prep_manual_confirm`, never unguarded write).
  - `desktop-manual-only`: When ONLY Desktop GUI apps (`Claude Desktop` / `ChatGPT Desktop`) exist without any headless CLI runner, `scheduler-installer.ts` MUST NOT register broken background LLM jobs; instead register **Interactive Login Catch-Up** (OS Toast reminder with 1-click prompt to paste in Desktop Code/Codex tab -> `HEADLESS_RUNNER_UNAVAILABLE`).
- **Execution Bounds**: `maxTurns <= 40` (default `24`), `timeoutSec = 900`, `maxRetries = 2` (exponential backoff `60s -> 180s`), circuit-breaker halts remaining weekend queue after 2 consecutive fatal errors + sends `URGENT`.

## 2. OS Scheduler, Browser Auto-Recovery & Push Notifier
- **OS Background Execution Context (`scheduler-installer.ts`, default `PAUSED`)**:
  - **Windows Task Scheduler**: MUST use `LogonType=InteractiveToken` (never Session 0 / logged-off, which blocks Chromium & WinRT toast), `StartWhenAvailable=true`, and sleep-inhibit via PowerShell P/Invoke helper (`SetThreadExecutionState` — zero native Node FFI deps).
  - **macOS `launchd`**: MUST inject `EnvironmentVariables.PATH` (`/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin`) inside the plist, guard Asia/Seoul timezone, use `caffeinate -dims`, and run multi-day sequential catch-up via `schedule-ledger.ts`.
  - **Linux `systemd --user`**: check `loginctl enable-linger <user>` + capture `DISPLAY`/`DBUS_SESSION_BUS_ADDRESS` (`Persistent=true`, `systemd-inhibit --what=idle:sleep`; if headless/no-X11 -> `BROWSER_RECOVERY_NEEDED`).
- **Browser & Sidepanel Auto-Recovery (`preflight-wake-check.ts`)**:
  1. First pull Tab 2 `PAUSE_ALL_AUTOMATION` -> `.runtime/PAUSE_ALL.json` (fail-closed `BOARD_UNREACHABLE_PAUSE_CHECK` if `strictPauseSync=true`).
  2. Probe browser + `$DL` sidepanel + `blogId !== null` + Auto-Approve Pass BEFORE locks/LLM.
  3. If browser closed & `browserRecovery.autoLaunchProfile=true`, launch configured browser binary (`chrome`/`msedge`/`whale`) with `--profile-directory="<profileDirectory>"` (no credentials touched), poll `$DL` up to `waitReadySec` (`30s`). If still unready or Naver login/CAPTCHA required -> clean abort + `URGENT` (`BROWSER_RECOVERY_NEEDED`).
  4. Mid-run session expiry (`NID_AUT`/`NID_SES`) or CAPTCHA immediately aborts, writes `pending-ops.json` (`needs_reconcile`), releases T1/T2 locks, and notifies `URGENT`.
- **Push Notifier (`src/adapters/notify/notifier.ts`)**: Default OS Toast (WinRT/PS, `osascript`, `notify-send`) + optional remote (**Telegram 1st rec**, Discord/Slack webhook, Email/SMTP). `URGENT` vs `DIGEST`, secret/PII redaction. **Store actual webhook URLs and bot tokens ONLY in untracked `$W/.runtime/notify-secrets.json` (`0600`)**; Git-tracked `$P/governance.json` holds `allowedWebhookHosts` (hostnames only, zero secrets).

## 3. Multi-Account Isolation, Kill-Switch, Telemetry & Maintenance
- **Multi-Account Orchestration**: `browser-profile-binder.ts` + `profiles/<blogId>/browser-binding.json` (`{expectedBlogId, browserApp, profileDirectory, profileLabel, accountHint}`). For multi-blog unattended runs, process sequentially per profile: release T1 lock -> launch/focus next browser profile (`sequential-profile-launch`) -> verify `blogId === expectedBlogId` (else deny `ACCOUNT_BROWSER_MISMATCH`). Isolate `post-memory.jsonl` per `blogId` while enforcing cross-account topic/photo dedup across `profiles/*/memory/post-memory.jsonl`.
- **Kill-Switch & Telemetry**: `.runtime/PAUSE_ALL.json` `<->` Tab 2 `PAUSE_ALL_AUTOMATION` (`npm run pause|resume`, mandatory pre-flight sync). `usage-telemetry.ts` supports both `api_token_priced` (model pricing table) and `subscription_run_quota` (run count + turn/pass-minute budgets); `PreToolUse` enforces `monthlyHardCap`.
- **Upgrade, Prune, Backup & Drift**: `upgrade-safe.ts` (`--from-builder <repoOrPath>` or Git bundle -> verify locks=0 & `pendingOps=0` -> backup `$W` state + Git branch -> 3-way merge preserving `$P/rules/custom-*.md` & `$W/profiles/*` -> idempotent `src/migrations/` -> `check && doctor` -> auto-rollback on fail); `cleanup-retention.ts` (`maintenance:prune`, **NEVER auto-delete `_inbox/`**, `<10GB` alert); `backup-bundle.ts` (`backup:export|restore`, secret-scanned); `npm run doctor -- --live` -> `MCP_SCHEMA_DRIFT_RUN_UPGRADE`.

## 4. Multi-Client Auto-Install & Live Verify (`install-clients.ts`, `verify-clients.ts`)
`npm run plugin:install-clients|uninstall-clients|verify-clients`. `.bak` backup + lossless atomic merge + `$W/.runtime/installed-clients.json` (**NEVER write `.datalab-installed.json`**):
- **Claude Code CLI**: `.claude-plugin/{plugin,marketplace}.json` + `claude plugin` / `claude mcp add` or `.mcp.json`/`.claude/settings.json`.
- **Claude Desktop**: OS `claude_desktop_config.json` `mcpServers` merge + restart notice.
- **ChatGPT Desktop (Codex tab) / Codex CLI**: `.codex-plugin/plugin.json` + `~/.codex/config.toml` atomic merge + `~/.agents/skills/` link (primary local shell & MCP path).
- **ChatGPT Desktop (general Chat tab)**: OpenAI remote connectors require public HTTPS and CANNOT reach raw `127.0.0.1`; direct users to **Codex tab** (or explicitly document user-managed HTTPS tunnel opt-in as advanced-only).
- **Gemini CLI / Cursor / Windsurf**: `gemini-extension.json` (`contextFileName: "GEMINI.md"`) / `.cursor/mcp.json` / Windsurf MCP config + Tier-B hook-parity warning banner.
- **Antigravity**: Register `$P` directly as local plugin path (single source of truth in `$P`, no duplicate copy drift; **NEVER hand-edit host `config.json`**) + UI toggle guide.

## 5. Dual MCP Transport & Prompts/Resources (`src/mcp/blog-runtime-server.ts`)
- Built with `@modelcontextprotocol/sdk`: expose 11 skills via **`prompts/list`** + `AGENTS.md`/profile/board via **`resources/list`**.
- Default **`stdio`** + optional **`--transport=http --host=127.0.0.1`** Streamable HTTP (Bearer token + `Origin` check, **hard-deny `0.0.0.0`**, managed PID file `$W/.runtime/http-bridge.pid` via `npm run mcp:http:start|stop|status`).
- Auto-resolve `$W` via `resolveWorkspaceRoot()` (`DATALAB_WORKSPACE_ROOT` -> parent `$W` -> `~/.datalab-autopilot-workspace.json` pointer).
