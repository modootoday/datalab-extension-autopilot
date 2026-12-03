# Phase 5 & 5.5 — 15 Test Suites, Live Provisioning, Mock Dry-Run & Auto-Install

Load alongside: [lifecycle-installer-mcp.md](../contracts/lifecycle-installer-mcp.md), [target-layout-and-dod.md](../contracts/target-layout-and-dod.md).

## Phase 5: Verification, Provisioning & Dry-Run

1. **Pass `npm run check` (`typecheck + lint + build + test + secret:scan + governance:audit + spec:check`) Covering All 15 Test Suites**:
   1. `PreToolUse` 8 rules (incl. inline network scripts & `monthlyHardCap`) + `PreInvocation` + `.runtime/notify-secrets.json` domain allowlist
   2. `Stop` disk-persisted `stopBlockCount >= 2` in `.runtime/session-lock.json` + `pending-ops.json` `needs_reconcile` handoff
   3. L0/L1 resolution + `budget-ledger` + `usage-telemetry` (both `api_token_priced` & `subscription_run_quota`)
   4. `governance-audit` (`plugin.json`/namespace/`6000B`/`24000B`/`1500B`/`6000tok`/SoD/0 personal files or webhook secrets in `$P`)
   5. Cross-OS (`$W` cloud-avoid+`GetFolderPath('Desktop')` shortcut+home pointer, NFC, ASCII stage, IM v6/v7 & `System32\convert.exe`, CJK, proxy/PATH)
   6. `engine-router` P0/P1 HMAC-signed probe gate (portrait pillarbox + Chromium/resvg Korean infographic + 2-tier `privacy-blur-guard` fail-closed gate)
   7. `host-editor-mutex` `120s` + `recover:pending` reconciliation + bounded `180s` `awaiting_confirm` poll + `publish-cadence-advisor` + `weekly-queue` + pre-flight `PAUSE_ALL` pull + Google CAS/Docs fallback/`activeMachineId` + Local Office (`jszip`/`w:ins`/`w:del`/`w15:done`/`~$`/`EBUSY` replay/BOM/`migrate-to-google`)
   8. `drafts/` + escaped `<untrusted_source>` (closing-tag breakout blocked) + `exifr` EXIF + `-strip` binary check + FFmpeg keyframes + `ffprobe` 16:9/9:16
   9. 0-token preflight + `compliance-guard` (`legal-lexicon.ko.json` KFTC paraphrases & YMYL/no map screenshot) + `fact-crosscheck` + cross-account/`draft_list` dedup + 7 cognitive modules (incl. 0-new-claims polish diff)
   10. `$MCP` (`@modelcontextprotocol/sdk`, `stdio` + `127.0.0.1` Streamable HTTP auth + `0.0.0.0` deny + `prompts/list` 11 + `resources/list` + `$W` auto-resolve + Tier-B `$DL` proxy) + `cycle-runner` (`headless-runner.json`, `maxRetries`, `desktop-manual-only` fallback)
   11. `secret-scan` (incl. `dist/`, Slack/Discord/Telegram webhooks, OAuth `refresh_token`, `AIza`, `sk-ant-`)
   12. 8 `src/ops/` domains + Tab 5 `adopt` promotion + comment auto-submit deny
   13. Scheduler (`InteractiveToken`/`launchd` `PATH`/`linger`)/catch-up/`preflight-wake-check` (browser auto-launch recovery)/`browser-profile-binder` (multi-account sequential)/`notifier`/`PAUSE_ALL`/`human-error-catalog` (20+)
   14. `upgrade:safe` (3-way merge preserving `custom-*.md`)/`maintenance:prune` (preserve `_inbox/`)/`backup:export|restore`/`doctor --live` drift
   15. `install-clients` (`.bak` + lossless merge + `installed-clients.json` + `uninstall-clients` restore) + `verify-clients`
2. **Real Provisioning from `$W/.runtime/bootstrap-state.json`**:
   - Run built `board:init` (Google 5-Tab Sheet or `$W/board/$KB.xlsx` + UTF-8 BOM CSV).
   - Run built `onboard` (write real `rev-0001`, `browser-binding.json`, initial `post-memory.jsonl` if browser connected; else record `BOOTSTRAP_PARTIAL_PENDING_BROWSER`).
3. **Doctor & Mock Dry-Runs**:
   - Run `doctor` + mock dry-runs (Zero-Input, `drafts/<today>-smoke-test/`, `ops:report --cadence=weekly --dry-run`), then remove smoke-test artifacts. **NEVER call real Naver draft-save, publish, or comment submit during Phase 5.**
   - Persist Phase 5 via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 5`.

## Phase 5.5: Multi-Client Auto-Install & Live Handshake

1. If host sandbox blocks writes to `~/.claude`, `~/.codex`, `~/.cursor`, or OS scheduler configs, print the exact 1-line `npm --prefix "$P" run plugin:install-clients` command for the user's local terminal and pause until confirmed.
2. Run `npm run plugin:install-clients` for all Confirm-1 approved AI apps (`.bak` backup + lossless atomic merge + `$W/.runtime/installed-clients.json`; **NEVER hand-edit Antigravity `config.json`** — register `$P` directly without duplicate copies; **NEVER write `.datalab-installed.json`**; for Tier-B hosts in `mcp_proxy_only` mode, remove any raw `$DL` entry from the Tier-B host MCP config while backing up the removed entry in `.bak` + `installed-clients.json` for `uninstall-clients` restore, and print the Tier-B native shell limitation banner; ChatGPT Desktop **Codex tab** & Codex CLI share `~/.codex/config.toml` + `.codex-plugin/plugin.json` / `~/.agents/skills/` link; inform general Chat tab users to use Codex tab since raw `127.0.0.1` is unreachable from OpenAI cloud connectors).
3. Run `npm run plugin:verify-clients` to validate JSON/TOML syntax, confirm raw `$DL` is absent on Tier-B `mcp_proxy_only` host configs, and execute a live MCP handshake (`initialize` -> `tools/list` -> `prompts/list` -> `resources/list`) proving `$W` auto-resolution.
4. Persist Phase 5.5 via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 5.5`.
