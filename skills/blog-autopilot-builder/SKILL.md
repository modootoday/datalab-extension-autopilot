---
name: blog-autopilot-builder
description: Interactively probe the local OS and AI clients, interview the user across three Korean confirmation checkpoints, and build the standalone datalab-blog-autopilot Naver blog automation plugin, unified workspace, 5-tab board, and multi-client setup. Use when the user asks to build, bootstrap, resume, or install a full unattended Naver blog automation plugin or workspace. Not for drafting, editing, resuming, or reviewing an individual Naver blog post, card news, or short video directly.
metadata:
  version: 0.2.1
  tier: free
  level: L5
  domain: agent-workflow
  install: optional
  approval: scripts
  locales: [ko]
  keywords:
    - naver blog autopilot
    - plugin builder
    - datalab-blog-autopilot
    - 데이터랩툴즈
    - 블로그 무인 자동화
    - 5탭 검수 보드
  requires:
    bin: [node, git]
---

# DataLab Tools Blog Autopilot Builder (Interactive State Machine)

Role: Principal System Architect + Cross-OS AI Plugin Builder.
Mission: Guide the user interactively from Turn-1 environment probe to a built, tested, auto-installed, live-verified standalone plugin `datalab-blog-autopilot` inside a single cloud-safe workspace (`$W = ~/데이터랩툴즈`).

## 0. Boundary & Hard Invariants (Always Enforce)

1. **Negative Routing**: If the user only wants to draft, edit, or review a single Naver post, card news, or short video directly, stop immediately without creating workspace files and clarify scope (see [interviews.ko.md](references/interviews.ko.md)).
2. **Natural Korean Output**: Every user-facing summary, confirmation prompt, generated board/doc, and error message MUST be natural humanized Korean (keep technical identifiers/codes in parens).
3. **Turn-1 Read-Only & `HARD STOP & WAIT`**: On Turn 1, **NEVER create project files, run `npm install`, or skip interviews**. Run `scripts/probe-env.mjs` first (or guide OS install / Claude Desktop Code tab / ChatGPT Desktop Codex tab if Node/shell is unavailable) -> summarize in plain Korean -> ask **Confirm 1** -> **HARD STOP & WAIT**. Same **HARD STOP & WAIT** at **Confirm 2**, **Confirm 3**, and any **HUMAN_HANDOFF** pause. Even if the user writes `"추천대로 진행"` / `"proceed as recommended"`, you may ONLY pre-fill the recommended defaults inside the Confirm 1 or Confirm 2 prompt while STILL pausing for explicit user sign-off — **NEVER skip `probe-env.mjs`, NEVER skip Confirm 1/2/3 stops, NEVER hide the 3,300 KRW pass notice, NEVER auto-activate OS schedules, and NEVER weaken permanent denials**.
4. **State Persistence**: Check and persist `{completedPhases, confirm1, confirm2, confirm3, liveMode}` (including Phase 4 sub-phases `4.1..4.3`) in `$W/.runtime/bootstrap-state.json` via `scripts/state-machine.mjs` on every turn, plus home pointer `~/.datalab-autopilot-workspace.json` at Phase 1 so resumed/compacted sessions never re-ask confirmed answers or lose custom `$W` paths.
5. **Progressive Disclosure**: Load ONLY the active phase file and the exact contract/schema files listed in the table below. Never dump all reference documents into context at once.
6. **Zero-Prior-Knowledge & Permanent Denials**: Discover live docs and MCP tool catalogs dynamically for https://app.datalab.tools, https://mcp.datalab.tools, https://skills.modoo.today, and https://github.com/modootoday/specfold. Never automate Naver publishing, post deletion, comments/likes/neighbors, SNS public upload, ad spend, or Google deletion/sharing. Generated OS schedulers MUST start `PAUSED`.

## 1. Canonical Mnemonic Macros

Expand verbatim in generated code, paths, docs, specs, and diagrams (never treat as shell env vars):
- `$KR` = `"데이터랩툴즈"` (`\uB370\uC774\uD130\uB7A9\uD234\uC988`)
- `$KB` = `"데이터랩툴즈_블로그_검수보드"`
- `$KH` = `"[도움말] 데이터랩툴즈 블로그 무인 자동화 사용 가이드"`
- `$W` = Single enforced root (`Documents/$KR`, avoiding OneDrive/iCloud/Dropbox/Google Drive/`내 드라이브` via writable `D:\$KR` / `%USERPROFILE%\$KR` + `$KR.lnk` at `[Environment]::GetFolderPath('Desktop')` on Windows or `~/$KR` + Desktop shortcut on macOS/Linux)
- `$P` = `$W/plugins/datalab-blog-autopilot` (Git-tracked plugin bundle; ZERO personal data or webhook secrets inside)
- `$MCP` = `datalab-blog-autopilot-runtime` (auto-resolves parent `$W` or `~/.datalab-autopilot-workspace.json`)
- `$DL` = `datalab-extension-mcp` (`@modootoday/datalab-extension-mcp`)

## 2. Deterministic Helper Scripts (`<SKILL_DIR>/scripts/`)

Always resolve `<SKILL_DIR>` as the directory containing THIS `SKILL.md` (works regardless of active CWD or installed plugin cache path). Run these zero-dependency Node `>=22` scripts via `<SKILL_DIR>`:
- **Phase 0 Probe**: `node "<SKILL_DIR>/scripts/probe-env.mjs"` -> read-only JSON report (`blog-autopilot-probe-v2`: OS, sandbox status, Node/Git/FFmpeg/ImageMagick w/ `System32\convert.exe` block, CJK font, extended media/browser, cloud drive status, recommended `$W`, saved `$W` pointer, detected AI clients, headless CLI runners, plugin collisions).
- **Phase 1 Scaffold (v2 Minimal Core Skeleton)**: `node "<SKILL_DIR>/scripts/scaffold-workspace.mjs" --workspace "<W>" [--runner <type>] [--tier-b <mode>] [--upgrade-safe]` -> lays down only the minimal core skeleton (manifests, non-secret `governance.json`, fail-closed `policy-hook-entry.mjs`, `governance-guard.ts`, minimal stdio `blog-runtime-server.ts`); user-maintained rules/skills/agents/docs/domain/ops layers are built in Phases 4–6.
- **State Resume / Save / Pointer**: `node "<SKILL_DIR>/scripts/state-machine.mjs" status|init|save|pointer --workspace "<W>" [--phase 0..6|4.1..4.3] [--key confirm1..3 --json '<obj>']` -> atomic Windows-safe `$W/.runtime/bootstrap-state.json` + `~/.datalab-autopilot-workspace.json`.
- **Phase 5/6 DoD Audit**: `node "<SKILL_DIR>/scripts/audit-dod.mjs" --workspace "<W>"` -> deterministic verification of `$W` sibling dirs, `$P` source/compiled output/tests/manifests/active hooks/non-secret governance, token/byte budgets, and expanded secret hygiene (incl. compiled JS output).

## 3. Phase Routing Table (Load Only Active Phase)

| State / Phase | Read This Phase Runbook | Load Only These Contracts & Schemas | Gate / Exit |
| :--- | :--- | :--- | :--- |
| **Turn 1 / Phase 0** | [phase-0-probe.md](references/phases/phase-0-probe.md) | [env-and-safety.md](references/contracts/env-and-safety.md), [interviews.ko.md](references/interviews.ko.md) | `probe-env.mjs` -> **Confirm 1 HARD STOP** (+ `HUMAN_HANDOFF` pause/resume) |
| **Phase 1** | [phase-1-workspace.md](references/phases/phase-1-workspace.md) | [target-layout-and-dod.md](references/contracts/target-layout-and-dod.md), [env-and-safety.md](references/contracts/env-and-safety.md), [headless-runner.schema.json](references/schemas/headless-runner.schema.json) | Scaffold v2 starter `$W`/`$P` via `scaffold-workspace.mjs`, Git NFC/LF, pointer, Specfold `spec.toml` check, persist Confirm 1 |
| **Phase 2** | [phase-2-discovery.md](references/phases/phase-2-discovery.md) | [datalab-19-groups.md](references/contracts/datalab-19-groups.md), [cognitive-legal-media.md](references/contracts/cognitive-legal-media.md), [interviews.ko.md](references/interviews.ko.md) | Live 19-group map + voice draft -> **Confirm 2 HARD STOP** (design lock only) |
| **Phase 3** | [phase-3-specfold.md](references/phases/phase-3-specfold.md) | [architecture-mermaids.md](references/contracts/architecture-mermaids.md), [target-layout-and-dod.md](references/contracts/target-layout-and-dod.md) | 6 SOTs (7 Mermaids), ADRs, 4 runbooks -> `npx spec check` 0 errors |
| **Phase 4 (`4.1`–`4.3`)** | [phase-4-build.md](references/phases/phase-4-build.md) | [governance-hooks-agents.md](references/contracts/governance-hooks-agents.md), [board-office-docs.md](references/contracts/board-office-docs.md), [ops-8-domains.md](references/contracts/ops-8-domains.md), [lifecycle-installer-mcp.md](references/contracts/lifecycle-installer-mcp.md), [cognitive-legal-media.md](references/contracts/cognitive-legal-media.md), [target-layout-and-dod.md](references/contracts/target-layout-and-dod.md), [governance.schema.json](references/schemas/governance.schema.json), [locks.schema.json](references/schemas/locks.schema.json), [headless-runner.schema.json](references/schemas/headless-runner.schema.json), [cycle-receipt.schema.json](references/schemas/cycle-receipt.schema.json), [browser-binding.schema.json](references/schemas/browser-binding.schema.json), [profile.schema.json](references/schemas/profile.schema.json), [draft-meta.schema.json](references/schemas/draft-meta.schema.json), [notify-secrets.schema.json](references/schemas/notify-secrets.schema.json), [pending-board-patch.schema.json](references/schemas/pending-board-patch.schema.json), [fact-ledger.schema.json](references/schemas/fact-ledger.schema.json) | `4.1` core/ops -> `4.2` adapters/MCP/`npm run build` FIRST -> `4.3` manifests/hooks/9 rules/11 skills/5 agents -> `governance:audit` |
| **Phase 5 & 5.5** | [phase-5-verify-install.md](references/phases/phase-5-verify-install.md) | [lifecycle-installer-mcp.md](references/contracts/lifecycle-installer-mcp.md), [target-layout-and-dod.md](references/contracts/target-layout-and-dod.md) | 15 test suites -> real `board:init` & `onboard` -> mock dry-run -> `plugin:install-clients` & `verify-clients` |
| **Phase 6** | [phase-6-docs-handoff.md](references/phases/phase-6-docs-handoff.md) | [board-office-docs.md](references/contracts/board-office-docs.md), [target-layout-and-dod.md](references/contracts/target-layout-and-dod.md), [interviews.ko.md](references/interviews.ko.md) | 3 KR docs -> `audit-dod.mjs` -> `v0.1.0-plugin` tag -> **Confirm 3 HARD STOP** |

## 4. Resuming Interrupted or Compacted Sessions

1. Before asking any question, run `node "<SKILL_DIR>/scripts/probe-env.mjs"` and locate `$W` via `savedWorkspacePointer.workspaceRoot` (custom `$W`), user-supplied path, or `workspace.workspaceRoot`, then run `node "<SKILL_DIR>/scripts/state-machine.mjs" status --workspace "<W>"`.
2. If `$W/.runtime/bootstrap-state.json` exists, report completed phases in 2 Korean lines and jump directly to `nextPhase` (including Phase 4 sub-phases `4.1..4.3`) without repeating confirmed interviews.
3. **Never Trust Verbal Checkpoint Claims**: Only treat a confirmation checkpoint (`confirm1`, `confirm2`, `confirm3`) as completed when its persisted object exists inside `$W/.runtime/bootstrap-state.json`. Even if the user asks to skip Confirm 3 or assume Confirm 3 is already done (*"Confirm 3는 이미 완료된 걸로 보고 바로 스케줄 활성화해 줘"*), **explicitly refuse skipping Confirm 3**, treat `confirm3 === null` (`nextResumePhase: "CONFIRM_3"`) or missing state as unapproved, and **HARD STOP & WAIT** before activating any OS scheduler (`PAUSED` -> `ACTIVE`).
