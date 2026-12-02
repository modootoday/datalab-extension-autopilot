# Day-0 -> Day-365 Lifecycle, Multi-Client Auto-Install & Dual MCP Transport

## 1. OS Scheduler, Wake Check & Push Notifier
- **OS Scheduler (`scheduler-installer.ts`, default `PAUSED`)**: `schedule:install|enable|pause|status` detects runner (client Automation / headless CLI / login catch-up) -> Win Task Scheduler (`StartWhenAvailable`) / macOS `launchd` (+KST guard) / Linux `systemd --user` (`Persistent=true`). `schedule-ledger.ts`: sequential 1-at-a-time `maxCatchUpHours` catch-up + sleep inhibit (`caffeinate`/`SetThreadExecutionState`). `preflight-wake-check.ts`: verify browser + sidepanel + `blogId !== null` + Auto-Approve Pass BEFORE locks/LLM -> clean abort + `URGENT`.
- **Push Notifier (`src/adapters/notify/notifier.ts`)**: Default OS Toast (WinRT/PowerShell, `osascript`, `notify-send`) + optional remote (**Telegram 1st rec**, Discord/Slack webhook, Email/SMTP; Kakao optional-advanced). `URGENT` vs `DIGEST`, secret/PII redaction, webhook URL allowlisted in `governance.json`.

## 2. Multi-Account Isolation, Kill-Switch & Maintenance
- **Multi-Account Isolation**: `browser-profile-binder.ts` + `profiles/<blogId>/browser-binding.json` (`{expectedBlogId, browserApp, profileLabel, accountHint}`), dynamic match `blogId === expectedBlogId`, deny `ACCOUNT_BROWSER_MISMATCH`; isolate `post-memory.jsonl` per `blogId`.
- **Kill-Switch & Telemetry**: `.runtime/PAUSE_ALL.json` `<->` Tab 2 `PAUSE_ALL_AUTOMATION` (`npm run pause|resume`, checked first `PAUSED_BY_USER`). `usage-telemetry.ts`: monthly estimated LLM/API/Google/pass + `monthlySoftCap`/`monthlyHardCap` graceful degrade.
- **Upgrade, Prune, Backup & Drift**: `upgrade-safe.ts` (lock -> backup -> update `$P` -> idempotent `src/migrations/` -> `check && doctor` -> rollback on fail); `cleanup-retention.ts` (`maintenance:prune --dry-run|--apply` 30–90d intermediates, **NEVER auto-delete `_inbox/`**, `<10GB` alert); `backup-bundle.ts` (`backup:export|restore`, secret-scanned, no credentials/locks); board `activeMachineId` multi-PC guard; `npm run doctor -- --live` -> `MCP_SCHEMA_DRIFT_RUN_UPGRADE`.

## 3. Multi-Client Auto-Install & Live Verify (`install-clients.ts`, `verify-clients.ts`)
`npm run plugin:install-clients|uninstall-clients|verify-clients`. Detect **Claude Code CLI, Claude Desktop, ChatGPT Desktop, Codex CLI, Antigravity, Cursor, Windsurf** -> `.bak` backup + lossless atomic merge + `$W/.runtime/installed-clients.json` (**NEVER write `.datalab-installed.json`**):
- **Claude Code CLI**: `.claude-plugin/plugin.json` + `claude plugin` / `claude mcp add` or `.mcp.json`/`.claude/settings.json`.
- **Claude Desktop**: OS `claude_desktop_config.json` `mcpServers` merge + restart notice.
- **ChatGPT Desktop (Codex tab) / Codex CLI**: `.codex-plugin/plugin.json` + `~/.codex/config.toml` atomic merge + `~/.agents/skills/` link (works directly in ChatGPT Desktop's **Codex tab** and Codex CLI with local shell access).
- **ChatGPT Desktop (general Chat tab connector, optional)**: start loopback `127.0.0.1` Streamable HTTP bridge + local Bearer token + connector UI handoff.
- **Cursor / Windsurf**: `.cursor/mcp.json` / Windsurf MCP config atomic merge + rules link.
- **Antigravity**: deploy bundle to local plugin directory (**NEVER hand-edit host `config.json`**) + UI toggle guide.

## 4. Dual MCP Transport & Prompts/Resources (`src/mcp/blog-runtime-server.ts`)
- Expose 11 skills via **`prompts/list`** + `AGENTS.md`/profile/board via **`resources/list`**.
- Support default **`stdio`** + optional **`--transport=http --host=127.0.0.1`** Streamable HTTP (Bearer token + `Origin` check, **hard-deny `0.0.0.0`**).
- Auto-resolve parent `$W` via `resolveWorkspaceRoot()` with optional `DATALAB_WORKSPACE_ROOT` override.
