# datalab-extension-autopilot — Agent & Contributor Operating Guide

> **Purpose**: Zero-dependency, Cross-OS meta-plugin repository ([modootoday/datalab-extension-autopilot](https://github.com/modootoday/datalab-extension-autopilot)) that interactively interviews users and constructs the standalone `datalab-blog-autopilot` Naver blog automation workspace (`~/데이터랩툴즈`).

## 1. Specfold-First Editing Protocol (Mandatory)

This repository is governed by 7 Specfold SOTs, 1 ADR, and 2 Runbooks under `.spec/`. Before changing any file:

1. Check governing contracts: `npx @modootoday/specfold@0.7.2 context <path>`
2. Check downstream impact: `npx @modootoday/specfold@0.7.2 graph impact <doc-id>`
3. Update specs together with code via `npx @modootoday/specfold@0.7.2 new|edit|set`
4. Pass every automated gate before finishing: `npm run check`

### 5-Pillar + QA Governance Map
- **Architecture** (`sot:root/architecture-governance`): SRP, acyclic layers, pure core + injected I/O, `<=250` lines per `.mjs` module, `0` runtime `dependencies`, strict trust-boundary isolation from [modootoday/datalab-extension-mcp](https://github.com/modootoday/datalab-extension-mcp).
- **Agent** (`sot:root/agent-governance`): `AGENTS.md <= 6,000 B`, `SKILL.md <= 180 lines`, progressive disclosure by active phase only, SoD independent verification, Turn-1 `HARD STOP`, `bootstrap-state.json` resume, and `evals/` regression guards.
- **Human** (`sot:root/human-governance`): `Confirm 1/2/3` checkpoints, permanent ban on automated Naver publish/delete/social submit/ad spend, default `PAUSED` OS schedules, `.bak` backups before host config edits, natural Korean UX.
- **Persona & Journey** (`sot:root/persona-journey-governance`): 5 consumer persona cohorts (`P1`–`P5`), 5-stage Day-0→Day-365 user journey, jargon-free public landing & `suggestedPrompts`, upfront 3,300 KRW pass transparency, and jailbreak/bypass immunity.
- **Convention** (`sot:root/convention-governance`): 4-tier namespace isolation, pure Node 22 ESM (`.mjs`) + JSDoc + `node --test`, LF/UTF-8 NFC, Conventional Commits, lockstep bumps via `npm run release:bump -- <X.Y.Z>`.
- **Distribution** (`sot:root/builder-distribution`): 6 multi-host manifests + `evals/` + `blog-autopilot-builder` skill contract.
- **Verification & Convergence** (`sot:root/verification-convergence-governance`, `runbook:root/iterative-qa-convergence`): SSOT 8-matrix `qa/verification-catalog.json` + portable PR-managed CI policy `qa/ci-policy.json` (0-drift parity, honest `ci`/`local-full`/`live-connected` tiers, `os.tmpdir()` cleanup, `[QA 테스트]` Whale write guard, SHA-pinned reusable Actions, `ci-policy-gate`, `pr-automerge.yml`).

## 2. 4-Tier Namespace Invariants (Never Violate)

- **Repository**: [modootoday/datalab-extension-autopilot](https://github.com/modootoday/datalab-extension-autopilot)
- **Marketplace `name`**: `datalab-autopilot` (never `"modootoday"`)
- **Builder Plugin `name`**: `datalab-extension-autopilot` (distinct from generated `datalab-blog-autopilot`)
- **Skill Slug**: `skills/blog-autopilot-builder/` (never `datalab-*` prefix)

## 3. Repository Module Map (SRP Boundaries)

- `plugin.json`, `.claude-plugin/`, `.codex-plugin/`, `.agents/`, `gemini-extension.json` — multi-host manifests (zero hooks/env/mcpServers in root manifests).
- `skills/blog-autopilot-builder/` — lean `SKILL.md` router + `skills/blog-autopilot-builder/references/` + pure-Node `probe-env.mjs`, `scaffold-workspace.mjs`, `state-machine.mjs`, `audit-dod.mjs`.
- `templates/datalab-blog-autopilot/` — v2 (`0.2.x+`) minimal core skeleton only (`template-manifest.json`, manifests, `governance.json`, fail-closed `policy-hook-entry.mjs`, core TS guard/locator/hook/MCP seam; `<= 30` files; user-owned layers built in Phases 4–6).
- `qa/` & `scripts/` — SSOT `qa/verification-catalog.json`, `qa/ci-policy.json`, CI/governance checkers (`scripts/lib/`, `scripts/qa/`, `check-*.mjs`, `qa-converge.mjs`, `release-bump.mjs`).
- `tests/` — deterministic cross-OS unit tests (`node --test`).
- `evals/` — behavioral regression prompts & graders.
- `.spec/` — Specfold SOTs, ADRs, and Runbooks.

## 4. Verification Commands

- Full gate: `npm run check`
- Individual gates: `npm run check:manifests`, `npm run check:skills`, `npm run check:governance`, `npm run check:public-surface`, `npm run check:templates`, `npm run check:qa-governance`, `npm run check:ci-policy`, `npm run qa:converge -- --profile=ci --strict`, `npm test`, `npm run check:spec`
- Release prep: `npm run release:bump -- <X.Y.Z>` then `node scripts/check-manifests.mjs --tag v<X.Y.Z>` (see `runbook:root/release-and-governance`).

## 5. PR-Only Delivery & Unattended CI (Mandatory)

- **No Direct Push to `main`**: Blocked by live GitHub Ruleset `main-ci-policy` (`id: 28642212`). Always work on a branch (`arks switch -c <branch>`), commit with `Arks-Change-Id: chg-<8-16 hex>`, run `arks push -u origin <branch>`, and open a PR (`arks pr create --base main`).
- **Auto-Merge (`pr-automerge.yml`)**: Automatically arms squash auto-merge on verified same-repo PRs (`hold` label or Draft pauses merge). Once 3-OS `ci-policy-gate` passes, GitHub squash-merges and deletes the branch.
- **Releases**: Land a release branch via PR first, pull `main`, then push annotated tag `vX.Y.Z`.
