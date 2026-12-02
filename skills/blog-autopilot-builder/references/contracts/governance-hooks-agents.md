# Generated Plugin Governance, 5 SoD Agents & 6 Lifecycle Hooks

## 1. Precedence & Token Budgets (`governance-audit.ts`)
- **Precedence**: `1. Platform > 2. L0 (remote or L0-local-baseline) > 3. Runtime Guards ($MCP + hooks) > 4. L1 governance/rules > 5. Profile Rev > 6. Presets`.
- **Budgets**: `rules/AGENTS.md` plain Markdown (no frontmatter, `<=6,000B`); individual rule `<=24,000` UTF-8 B; **`alwaysOn` total `<=6,000` tokens** (`Math.ceil(asciiBytes/4 + nonAsciiChars*1.3)`, max 3–4 core rules `<=1,500B` each; heavy rubrics in `skills/*/references/` and 0-token TS). SHA-256 bind at Start/Review; no mid-run hot-reload.

## 2. 9 Rules & 11 Skills inside `$P`
- **9 Rules (`$P/rules/*.md`)**: `ai-human-boundary`, `harness-governance`, `board-confirm-workflow`, `media-engine-priority`, `content-evidence-and-injection`, `blog-composition-and-breath`, `seo-titles-and-strategy`, `budget-and-locks`, `receipts-and-rollback`.
- **11 Skills (`$P/skills/<name>/SKILL.md` + `references/`)**: `bootstrap-install`, `draft-prepare`, `blog-write`, `board-sync`, `video-frame-extract`, `cardnews-create`, `shorts-create`, `profile-onboarding`, `analytics-and-rewrite`, `ops-reporting-and-trends`, `help-and-rollback`.

## 3. 5 SoD Agents (`$P/agents/*.md`, single-session phase split if host lacks subagents)
- `controller (high)`: sole writer (locks/budget/receipts/draft-save/snapshot/AI cells/alerts); DENY public/delete/self-cert -> `cycle-receipt.json`.
- `researcher (fast/std)`: read-only web/DataLab/KOGL1/`fact-crosscheck`/angle/intent/synthesis/`post-memory`; DENY writes/paid -> `research-brief-v1` + JSONs.
- `media-producer (std)`: P0 `FFmpeg`/`ImageMagick`/blur/infographics/TTS/P1 probe fallback; DENY body/public/unstripped/photoreal fake venue -> `media-manifest-v1`.
- `reviewer (fast/high)`: read-only QA + 4th read-aloud (0 new claims diff) + full readback; DENY any write/paid/partial-pass -> JSON Schema (`qualityAcceptance: false`).
- `computer-use-operator (std)`: consented T3 OS GUI only; DENY connector/`$DL`/CLI bypass & sensitive screens -> step log.

## 4. 6 Hooks (`policy-hooks.ts` + `$MCP` Dual Enforcement)
- **Host-Aware Hook Matrix**: Emit distinct verified hook configs per target host (Claude `PreToolUse`, Antigravity `call_mcp_tool|run_command`, Codex `/hooks` trust notice for non-interactive runs, Gemini CLI skill-only warning). Enforce ALL 8 rules inside `$MCP` regardless of host hook support.
- **Lifecycle Events**: `SessionStart` (inject state + `PAUSE_ALL`), `PreInvocation` (halt on `PAUSE_ALL.json`/`config-refresh-pending.json`), `PostToolUse`/`PostInvocation` (SHA-256 `hook-events.jsonl`), `Stop` (disk-persisted `stopBlockCount` per `{sessionId, lease}` in `.runtime/session-lock.json`: `<2` block, `>=2` log `LOCK_ORPHANED_MANUAL_RECOVERY` & release).
- **`PreToolUse` 8 Hard Rules**:
  1. `deny` public publish/delete/social auto-submit, missing 2-tier lock, `HOST_MULTI_EDITOR_BLOCKED`, `ACCOUNT_BROWSER_MISMATCH`, `pendingOperations > 0`, `PAUSE_ALL`/`config-refresh-pending`.
  2. `deny` shell/file tampering (`rm/del/mv/git clean/node -e/python -c/pwsh -enc/>`) on locks/state/hooks + direct browser Naver publish/editor URLs.
  3. `deny` Google delete/wipe/share.
  4. Check `Standing Grant` on paid tools.
  5. `deny` `$DL` media edit without signed `.runtime/engine-probe.json`.
  6. `deny` non-allowlisted egress (`curl/wget/iwr`, allow ONLY configured webhook URLs in `governance.json`) & phishing links.
  7. `deny` GUI bypass (`DATALAB_MCP_FIRST_VIOLATION`).
  8. Require explicit confirm on overwrite/budget change/manual social draft.
