# Generated Plugin Governance, 5 SoD Agents & 6 Lifecycle Hooks

Canonical schemas: [governance.schema.json](../schemas/governance.schema.json), [locks.schema.json](../schemas/locks.schema.json).

## 1. Precedence & Token Budgets (`governance-audit.ts`)
- **Precedence**: `1. Platform > 2. L0 (remote or L0-local-baseline) > 3. Runtime Guards (Host Hooks + $MCP) > 4. L1 governance/rules > 5. Profile Rev > 6. Presets`.
- **Budgets**: `rules/AGENTS.md` plain Markdown (no frontmatter, `<=6,000B`); individual rule `<=24,000` UTF-8 B; **`alwaysOn` total `<=6,000` tokens** (`Math.ceil(asciiBytes/4 + nonAsciiChars*1.3)`, max 3–4 core rules `<=1,500B` each; heavy rubrics in `skills/*/references/` and 0-token TS). SHA-256 bind at Start/Review; no mid-run hot-reload.

## 2. 9 Rules & 11 Skills inside `$P`
- **9 Rules (`$P/rules/*.md`)**: `ai-human-boundary`, `harness-governance`, `board-confirm-workflow`, `media-engine-priority`, `content-evidence-and-injection`, `blog-composition-and-breath`, `seo-titles-and-strategy`, `budget-and-locks`, `receipts-and-rollback`. User customizations live in `rules/custom-*.md` (preserved on `upgrade:safe`).
- **11 Skills (`$P/skills/<name>/SKILL.md` + `references/`)**: `bootstrap-install`, `draft-prepare`, `blog-write`, `board-sync`, `video-frame-extract`, `cardnews-create`, `shorts-create`, `profile-onboarding`, `analytics-and-rewrite`, `ops-reporting-and-trends`, `help-and-rollback`.

## 3. 5 SoD Agents (`$P/agents/*.md`, single-session phase split if host lacks subagents)
- `controller (high)`: sole writer (locks/budget/receipts/draft-save/snapshot/AI cells/alerts); DENY public/delete/self-cert -> `cycle-receipt.json`.
- `researcher (fast/std)`: read-only web/DataLab/KOGL1/`fact-crosscheck`/angle/intent/synthesis/`post-memory`; DENY writes/paid -> `research-brief-v1` + JSONs.
- `media-producer (std)`: P0 `FFmpeg`/`ImageMagick`/blur/infographics/TTS/P1 probe fallback; DENY body/public/unstripped/photoreal fake venue -> `media-manifest-v1`.
- `reviewer (fast/high)`: read-only QA + 4th read-aloud (0 new claims diff) + full readback; DENY any write/paid/partial-pass -> JSON Schema (`qualityAcceptance: false`).
- `computer-use-operator (std)`: consented T3 OS GUI only; DENY connector/`$DL`/CLI bypass & sensitive screens -> step log.

## 4. 6 Hooks & Host Hook-Parity Tiers (`policy-hooks.ts` + `$MCP`)
- **Explicit Hook Parity Matrix (Zero Security Illusions)**:
  - **Tier A (Full Native `PreToolUse` Enforcement)**: Claude Code (`PreToolUse`), Antigravity (`call_mcp_tool|run_command`), Codex CLI with trusted `/hooks`. `hooks/policy-hook-entry.mjs` intercepts ALL `$DL`, `$MCP`, and shell tool calls.
  - **Tier B (No Host `PreToolUse` — Gemini CLI, Codex untrusted `/hooks`, Cursor, Windsurf)**: `$MCP` alone CANNOT intercept direct sibling `$DL` calls or host-native shell/terminal commands. Therefore Tier-B hosts MUST either (a) operate in `enforcementMode: "mcp_proxy_only"` where `install-clients.ts` removes raw `$DL` from the host config (with `.bak` + restore metadata) and `blog-runtime-server.ts` spawns `$DL` as a managed child MCP client (`Client` + `StdioClientTransport`), enforcing all 8 `PreToolUse` rules before forwarding and terminating the child on EOF/`SIGINT`/`SIGTERM`, OR (b) operate in `read_prep_manual_confirm` mode (research/local prep only; user approves every Naver action via extension popup). **Tier-B Shell Warning**: Because `$MCP` proxy does NOT intercept host-native shell tools (`run_shell_command`, terminal), Tier-B hosts MUST keep shell auto-approval disabled or sandboxed and display an explicit Day-0 warning banner.
- **Lifecycle Events**: `SessionStart` (inject state + `PAUSE_ALL`), `PreInvocation` (sync board -> halt on `PAUSE_ALL.json`/`config-refresh-pending.json`/`monthlyHardCap`), `PostToolUse`/`PostInvocation` (SHA-256 `hook-events.jsonl`), `Stop` (disk-persisted `stopBlockCount` per `{sessionId, lease}` in `.runtime/session-lock.json` matching [locks.schema.json#/$defs/sessionLock](../schemas/locks.schema.json): `<2` block, `>=2` log `LOCK_ORPHANED_MANUAL_RECOVERY`, mark `pending-ops.json` `needs_reconcile`, & release).
- **`PreToolUse` 8 Hard Rules**:
  1. `deny` public publish/delete/social auto-submit, missing 2-tier lock, `HOST_MULTI_EDITOR_BLOCKED`, `ACCOUNT_BROWSER_MISMATCH`, `pendingOperations > 0` (except `recover:pending`), `PAUSE_ALL`/`config-refresh-pending`, or `monthlyHardCap` exceeded.
  2. `deny` shell/file tampering (`rm/del/mv/git clean/node -e/python -c/pwsh -enc/>`) on locks/state/hooks + direct browser Naver publish/editor URLs.
  3. `deny` Google delete/wipe/share.
  4. Check `Standing Grant` on paid tools.
  5. `deny` `$DL` media edit without valid non-expired HMAC-signed `.runtime/engine-probe.json`.
  6. `deny` non-allowlisted egress (`curl`/`wget`/`iwr`/`irm`/`Invoke-WebRequest`/`Invoke-RestMethod`/`Start-BitsTransfer` and inline network scripts `node -e.*fetch`, `python -c.*urllib|requests`); allow ONLY hostnames in `$P/governance.json` (`egressPolicy.allowedWebhookHosts`) matched against endpoints in untracked `$W/.runtime/notify-secrets.json`, and block phishing links.
  7. `deny` GUI bypass (`DATALAB_MCP_FIRST_VIOLATION`).
  8. Require explicit confirm on overwrite/budget change/manual social draft.
