# Changelog

All notable changes to `modootoday/datalab-extension-autopilot` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-12-03

### Added
- Minimal core-only v2 starter skeleton under `templates/datalab-blog-autopilot/` (`ownership: "core-skeleton-only"`, 24 core files: multi-host manifests, non-secret `governance.json`, fail-closed `hooks/policy-hook-entry.mjs`, core `governance-guard.ts` / `workspace-locator.ts` / `policy-hooks.ts` / minimal stdio `blog-runtime-server.ts`, `rules/AGENTS.md`, and `tests/core-guards.test.mjs`).
- Deterministic workspace scaffolder `skills/blog-autopilot-builder/scripts/scaffold-workspace.mjs` (`--upgrade-safe` preserves all user-owned rules, skills, agents, docs, profiles, boards, drafts, `PAUSE_ALL.json`, and `.runtime/notify-secrets.json`).
- Automated template integrity checker `scripts/check-templates.mjs` (`npm run check:templates`) and `tests/scaffold-workspace.test.mjs`, wired into `npm run check`, `ci.yml`, `release.yml`, and `scripts/release-bump.mjs`.

### Changed
- Activated the v2 (`0.2.x+`) minimal core skeleton contract in `.spec/sot/architecture-governance.sot.md`, `.spec/sot/builder-distribution.sot.md`, `.spec/sot/convention-governance.sot.md`, `SKILL.md`, `phase-1-workspace.md`, and `phase-4-build.md`, keeping all user-facing rules, skills, agents, docs, and domain/board/media/ops modules user-owned and maintained in Phases 4–6.

## [0.1.1] - 2026-12-03

### Added
- 6 new Draft 2020-12 JSON Schemas (`browser-binding`, `profile`, `draft-meta`, `notify-secrets`, `pending-board-patch`, `fact-ledger`) plus `tests/schemas.test.mjs`, bringing canonical runtime schemas to 10.
- `cycleRunnerLock` and `sessionLock` definitions in `locks.schema.json`, conditional validation rules in `headless-runner.schema.json` (`userDataDir` + `sidePanelRequired: true`) and `cycle-receipt.schema.json`, and 6 mandatory denial checks in `governance.schema.json`.
- 3 behavioral regression evals (`resume-phase4-subphases`, `desktop-manual-only-sandbox-handoff`, `tier-b-host-proxy-guard`) and automated SNS platform limit (`Threads <= 500`, `X <= 280w`) + CommonMark bold checks (`scripts/lib/social-checks.mjs`).
- Official GitHub Pages marketing site (`https://autopilot.datalab.tools/`) featuring DataLab Tools `--dt-*` brand tokens, 2D Canvas keynote hero stage with offline Korean Neural TTS, custom social preview assets, and `llms.txt`.
- First-class ChatGPT Desktop (Codex tab) manifest support (`.codex-plugin/plugin.json`) and unified Windows OpenAI.Codex MSIX + sandboxed PATH detection in `probe-env.mjs`.

### Changed
- Aligned MV3 browser recovery contracts (`lifecycle-installer-mcp.md`, `datalab-19-groups.md`, `architecture-mermaids.md`) with verified `x.app.datalab` behavior: side panel open requirement (`not_connected` non-retryable), explicit `browser` routing on multi-profile writes, and isolated `--user-data-dir` profile launch.
- Specified stdin-based non-interactive CLI execution (`claude -p`, `codex -a never exec`, `gemini -p ""`), Tier-B `$MCP` child proxy wiring (`Client` + `StdioClientTransport`) with raw `$DL` cleanup and native shell warnings, and 2-tier privacy protection copy across consumer surfaces.
- Expanded `audit-dod.mjs` (`audit-checks.mjs`, `audit-config-checks.mjs`) to verify `gemini-extension.json`/`GEMINI.md`/`package.json`/`tsconfig.json`, `PreToolUse` + `Stop` handlers, compiled `dist/hooks/policy-hooks` & `dist/mcp/blog-runtime-server`, and `.cjs`/`.mts`/`.html`/extensionless secret scanning.
- Aligned official helper extension references to `데이터랩툴즈 헬퍼` across site, docs, and interviews.

### Fixed
- Prevented `Confirm 3` skip on resume in `state-machine.mjs` (`nextResumePhase` returns `"CONFIRM_3"` when `confirm3 === null`) and fixed `phase-6-docs-handoff.md` save ordering.
- Fixed `agyCli` false positive in `probe-helpers.mjs` (requires `agy` binary on `PATH`, ignoring directory-only `.gemini/antigravity`), stale `$W` pointer handling, Linux/Win32 Whale binary paths, browser profile enumeration, and `~/.gemini/antigravity/plugins/` collision detection.

## [0.1.0] - 2026-12-02

### Added
- Specfold-first 5-pillar governance SOTs (`architecture-governance`, `agent-governance`, `human-governance`, `persona-journey-governance`, `convention-governance`), `builder-distribution` SOT, ADR-0001, and `release-and-governance` Runbook.
- 6 synchronized multi-host manifests (`plugin.json`, `.claude-plugin/{plugin,marketplace}.json`, `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json`, `gemini-extension.json`) with 4-tier namespace isolation and strict zero-warning host validation.
- Progressive-disclosure `skills/blog-autopilot-builder/` package (`SKILL.md`, `references/phases/phase-0..6.md`, `references/contracts/*.md`, `references/interviews.ko.md`) decomposed losslessly from v4 Hybrid SSOT.
- Zero-dependency pure-Node helper scripts (`probe-env.mjs`, `state-machine.mjs`, `audit-dod.mjs`) and repository governance/public-surface/release scripts (`check-manifests.mjs`, `check-skills.mjs`, `check-governance.mjs`, `check-public-surface.mjs`, `check-staged-links.mjs`, `release-bump.mjs`).
- Consumer-first `README.md` with 1-line AI copy-paste setup prompt, upfront 3,300 KRW pass disclosure, `CODE_OF_CONDUCT.md`, Cross-OS `node --test` unit tests (7 suites), 7 `P1`–`P5` behavioral regression `evals/`, and GitHub Actions CI/CD + two-stage release workflows.
