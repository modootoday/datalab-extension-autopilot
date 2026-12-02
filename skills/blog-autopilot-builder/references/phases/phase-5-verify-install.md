# Phase 5 & 5.5 — 15 Test Suites, Live Provisioning, Mock Dry-Run & Auto-Install

Load alongside: [lifecycle-installer-mcp.md](../contracts/lifecycle-installer-mcp.md), [target-layout-and-dod.md](../contracts/target-layout-and-dod.md).

## Phase 5: Verification, Provisioning & Dry-Run

1. **Pass `npm run check` (`typecheck + lint + build + test + secret:scan + governance:audit + spec:check`) Covering All 15 Test Suites**:
   1. `PreToolUse` 8 rules + `PreInvocation` + webhook allowlist
   2. `Stop` disk-persisted `stopBlockCount >= 2` in `.runtime/session-lock.json`
   3. L0/L1 resolution + `budget-ledger` + `usage-telemetry`
   4. `governance-audit` (`plugin.json`/namespace/`6000B`/`24000B`/`1500B`/`6000tok`/SoD/0 personal files in `$P`)
   5. Cross-OS (`$W` cloud-avoid+shortcut, NFC, ASCII stage, IM v6/v7 & `System32\convert.exe`, CJK, proxy/PATH)
   6. `engine-router` P0/P1 signed probe gate
   7. `host-editor-mutex` `120s` + `publish-cadence-advisor` + `weekly-queue` + Google CAS/Docs tabs/`activeMachineId` + Local Office (`jszip`/`w:ins`/`w:del`/`w15:done`/`~$`/`EBUSY`/BOM/`migrate-to-google`)
   8. `drafts/` + `<untrusted_source>` + FFmpeg keyframes + EXIF `-strip` binary check + `privacy-blur-guard` + `ffprobe` 16:9/9:16
   9. 0-token preflight + `compliance-guard` (KFTC/YMYL/no map screenshot) + `fact-crosscheck` + 7 cognitive modules (incl. 0-new-claims polish diff)
   10. `$MCP` (`stdio` + `127.0.0.1` Streamable HTTP auth + `0.0.0.0` deny + `prompts/list` 11 + `resources/list` + `$W` auto-resolve + dual guard) + `cycle-runner`
   11. `secret-scan`
   12. 8 `src/ops/` domains + Tab 5 `adopt` promotion + comment auto-submit deny
   13. Scheduler/catch-up/`preflight-wake-check`/`browser-profile-binder`/`notifier`/`PAUSE_ALL`/`human-error-catalog` 15+
   14. `upgrade:safe`/`maintenance:prune` (preserve `_inbox/`)/`backup:export|restore`/`doctor --live` drift
   15. `install-clients` (`.bak` + lossless merge + `installed-clients.json` + `uninstall-clients` restore) + `verify-clients`
2. **Real Provisioning from `$W/.runtime/bootstrap-state.json`**:
   - Run built `board:init` (Google 5-Tab Sheet or `$W/board/$KB.xlsx` + UTF-8 BOM CSV).
   - Run built `onboard` (write real `rev-0001`, `browser-binding.json`, initial `post-memory.jsonl` if browser connected; else record `BOOTSTRAP_PARTIAL_PENDING_BROWSER`).
3. **Doctor & Mock Dry-Runs**:
   - Run `doctor` + mock dry-runs (Zero-Input, `drafts/<today>-smoke-test/`, `ops:report --cadence=weekly --dry-run`), then remove smoke-test artifacts. **NEVER call real Naver draft-save, publish, or comment submit during Phase 5.**
   - Persist Phase 5 via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 5`.

## Phase 5.5: Multi-Client Auto-Install & Live Handshake

1. Run `npm run plugin:install-clients` for all Confirm-1 approved AI apps (`.bak` backup + lossless atomic merge + `$W/.runtime/installed-clients.json`; **NEVER hand-edit Antigravity `config.json`**; **NEVER write `.datalab-installed.json`**; ChatGPT Desktop **Codex tab** & Codex CLI share `~/.codex/config.toml` + `.codex-plugin/plugin.json` / `~/.agents/skills/` link, while ChatGPT Desktop general Chat tab optionally receives the `127.0.0.1` Streamable HTTP token + connector UI handoff).
2. Run `npm run plugin:verify-clients` to validate JSON/TOML syntax and execute a live MCP handshake (`initialize` -> `tools/list` -> `prompts/list` -> `resources/list`) proving `$W` auto-resolution.
3. Persist Phase 5.5 via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 5.5`.
