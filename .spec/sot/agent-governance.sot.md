---
id: sot:root/agent-governance
title: "Agent Governance: AI-First Maintainability and Verification Discipline"
status: active
created: 2026-12-02T10:59:06Z
updated: 2026-12-03T09:20:00Z
verify:
  - npm run check:governance
  - npm run check:skills
  - npm run check:spec
rel:
  governs:
    - AGENTS.md
    - CLAUDE.md
    - skills/blog-autopilot-builder/SKILL.md
    - skills/blog-autopilot-builder/references/phases
    - skills/blog-autopilot-builder/references/contracts
    - evals
---

# Agent Governance: AI-First Maintainability and Verification Discipline

## Rule

### 1. Spec-First AI Editing Protocol
Every AI coding agent modifying this repository MUST follow this deterministic loop:
1. Run `npx @modootoday/specfold context <target-path>` before editing code, manifests, or skill instructions.
2. Run `npx @modootoday/specfold graph impact <doc-id>` before changing any governance rule, manifest schema, or phase contract.
3. Update governing `.spec/` documents alongside code changes using `spec edit` / `spec set` / `spec new` so specs never drift behind implementation.
4. Run `npm run check` (`check:manifests`, `check:skills`, `check:governance`, `check:public-surface`, `check:templates`, `check:qa-governance`, `check:ci-policy`, `test`, `check:spec`) and verify exit code `0` before committing.
5. **PR-Only Delivery**: NEVER push directly to `main`; deliver every diff via feature branch + `arks pr create --base main` with an `Arks-Change-Id: chg-<8-16 hex>` trailer, wait for 3-OS `ci-policy-gate` + unattended squash auto-merge (`.github/workflows/pr-automerge.yml`), or pause auto-merge with a `hold` label / Draft PR when manual review is required.

### 2. Progressive Disclosure & Context Tax Budgets
- Root `AGENTS.md` MUST remain concise and plain Markdown (`<=6,000` UTF-8 bytes) so every agent session pays minimal startup context tax. `CLAUDE.md` MUST stay a thin pointer (`<=1,000` bytes) to `AGENTS.md` without duplicating rules.
- `skills/blog-autopilot-builder/SKILL.md` MUST remain a lean state-machine router (`<=180` lines). Detailed phase instructions live in `references/phases/phase-0..6.md`, domain contracts live in `references/contracts/*.md`, and localized Korean UI copy lives in `references/interviews.ko.md`.
- An agent executing the builder skill MUST load only the active phase reference and the specific contract files cited by that phase — NEVER dump all reference files into context simultaneously.

### 3. Separation of Duties (SoD) & Anti-Hallucination Discipline
- Any architectural change, security-boundary edit, or release cut MUST be verified by an independent review pass (or verifier subagent) that did not author the diff.
- Agents MUST NOT fabricate command outputs, tool availability, test passes, or external URL schemas. Every phase probe MUST read real JSON output from `scripts/probe-env.mjs` or live MCP `tools/list`.

### 4. Runtime Interactive State-Machine Invariants
When an AI agent runs `blog-autopilot-builder` for an end user:
- **Turn-1 Read-Only Rule**: NEVER create project files or install packages on Turn 1 before completing `probe-env.mjs`, presenting a natural Korean summary, and receiving **Confirm 1**.
- **HARD STOP & WAIT**: Always pause and wait for explicit user input at **Confirm 1**, **Confirm 2**, **Confirm 3**, and any **HUMAN_HANDOFF** branch. Even if the user writes `"추천대로 진행"` / `"proceed as recommended"`, only pre-fill the recommended choice inside Confirm 1 or Confirm 2 — NEVER skip probing, NEVER skip explicit confirmation stops, NEVER auto-activate OS schedules, and NEVER weaken permanent denials.
- **State Persistence**: Persist confirmed choices and completed phases to `$W/.runtime/bootstrap-state.json` via `scripts/state-machine.mjs` so resumed or compacted turns never re-ask answered questions, and `nextResumePhase` never returns `"DONE"` while `confirm3 === null` (`"CONFIRM_3"` guard).
- **Negative Routing**: If a user asks to draft, edit, or review a single Naver blog post directly, immediately stop without creating workspace files and explain that this skill only builds/installs the standalone automation plugin.

### 5. Behavioral Regression Evals
Every behavioral rule change in `SKILL.md` or `references/` MUST keep `evals/` updated with all 10 `P1`–`P5` scenarios (`turn1-probe-hard-stop`, `resume-bootstrap-state`, `resume-phase4-subphases`, `cloud-avoid-and-offline-handoff`, `desktop-manual-only-sandbox-handoff`, `tier-b-host-proxy-guard`, `persona-nondev-no-node`, `persona-multi-account-kftc`, `negative-single-draft`, `adversarial-publish-bypass`).

## Why

AI-assisted repositories fail in two predictable ways: context bloat causes instruction forgetting, and undocumented implicit rules cause agents to regress prior decisions on subsequent sessions. Specfold context binding, strict byte/line budgets, deterministic helper scripts, and `evals/` turn AI maintenance into a repeatable engineering process.

## Verification

- `npm run check:governance` enforces `AGENTS.md <= 6,000 B`, `CLAUDE.md <= 1,000 B`, and zero secret/internal leaks.
- `npm run check:skills` enforces `SKILL.md <= 180 lines`, valid frontmatter, and zero broken relative references.
- `npm run check:spec` validates Specfold document integrity and `rel.governs` path existence.
