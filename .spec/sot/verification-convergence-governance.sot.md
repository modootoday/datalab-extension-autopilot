---
id: sot:root/verification-convergence-governance
title: "Verification and Convergence Governance: Receipt-Driven QA SSOT"
status: active
created: 2026-12-03T08:20:00Z
updated: 2026-12-03T08:50:00Z
verify:
  - npm run check:qa-governance
  - npm run check:ci-policy
  - npm run qa:converge -- --profile=ci --strict --github-summary
  - npm run check:spec
rel:
  governs:
    - qa/verification-catalog.json
    - qa/ci-policy.json
    - .github/rulesets/main-ci-policy.json
    - .github/workflows/ci-policy-reusable.yml
    - .github/workflows/ci.yml
    - .github/workflows/governance-audit.yml
    - .github/workflows/pr-automerge.yml
    - scripts/check-qa-governance.mjs
    - scripts/check-ci-policy.mjs
    - scripts/qa-converge.mjs
    - scripts/qa
    - tests/qa-convergence.test.mjs
    - tests/ci-policy.test.mjs
---

# Verification and Convergence Governance: Receipt-Driven QA SSOT

## Rule

### 1. Receipt-Driven Convergence Invariant
- `qa/verification-catalog.json` is the single source of truth cataloging all 8 verification matrices (`39` items across `M1`–`M7`, 10 JSON schemas positive/negative, 19 `$DL` capability groups, 8 ops domains, 14 DoD gates, 15 test suites, 25 Korean error codes, 10 `evals/`, core CLI scripts, starter template runtime, `site/` Strict CSP & assets, and release archives).
- Convergence (`Pass N`) is strictly defined as `unverifiedCount === 0`, `openDefects(P0/P1) === 0`, and `newChangesInLastPass === 0`, backed by real observed execution receipts (`command` + `observedOutput` + `pass: true`).

### 2. Catalog Zero-Drift & Strict CSP Enforcement
- `npm run check:qa-governance` MUST verify 1:1 parity between `qa/verification-catalog.json` and live repository files (`contracts`, `schemas`, `evals`, `workflows`, `coreScripts`) so new artifacts cannot land without test/QA tracking.
- `site/index.html` MUST maintain a Strict Content-Security-Policy `<meta http-equiv="Content-Security-Policy">` (`default-src 'self'`) with zero inline style or event attributes.

### 3. Honest 3-Tier Execution Profiles
- **`ci`**: Deterministic cross-OS zero-dep runner inside GitHub Actions and `npm run check` (`100%` pass required under `--strict`).
- **`local-full`**: Adds local binary probes (`ffmpeg`/`ffprobe`/`magick`), ephemeral `127.0.0.1` HTTP `_site` asset checks, and optional isolated CLI evals.
- **`live-connected`**: Adds live Naver Whale `$DL` read-only and guarded draft verification.
- Missing external binaries, offline browsers, or absent LLM credentials MUST be recorded honestly as `SKIPPED_ENV_UNAVAILABLE` — never fabricated as `PASS`.

### 4. Isolation & Naver Safety Guardrails
- Ephemeral QA workspaces, fake host configs, and receipt ledgers MUST reside solely in `os.tmpdir()` (`autopilot-qa-*`) and be deleted in `finally` (`REM_TEMP = 0`).
- Live Naver Whale writes MUST call `assertQaDraftTitle(title)` (`title.startsWith("[QA 테스트]")`) before mutating; real user drafts and real host dotfiles remain untouched, and permanent denials (`publish`, `scheduled_publish`, `delete`, `comment/like/neighbor submit`, `cookie` storage, `ad-spend`) remain unconditionally blocked.

### 5. SoD Independent Audit Gate
- Any code, schema, or contract remediation during a convergence loop MUST pass `npm run check`, an independent read-only verifier review (`VERDICT: PASS (P0: 0 | P1: 0)`), and a follow-up `Pass N+1` re-verification before closure. See [[runbook:root/iterative-qa-convergence]].

### 6. GitHub Actions CI Policy, PR Protection & Supply-Chain Hardening
- `qa/ci-policy.json` is the declarative SSOT for the portable GitHub Actions CI policy, consumed by `npm run check:ci-policy` (`scripts/check-ci-policy.mjs`), `.github/workflows/ci-policy-reusable.yml`, caller workflows (`ci.yml`, `governance-audit.yml`, `pr-automerge.yml`), and the repository ruleset blueprint `.github/rulesets/main-ci-policy.json`.
- Every external `uses:` action across `.github/workflows/` MUST be pinned to an immutable 40-hex commit SHA, declare top-level `permissions: contents: read` without top-level `contents: write` or `write-all`, set `persist-credentials: false` on `actions/checkout`, declare `concurrency:`, and avoid `pull_request_target`.
- `.github/workflows/ci.yml` MUST run cross-OS verification (`ubuntu-latest`, `windows-latest`, `macos-latest`) via `./.github/workflows/ci-policy-reusable.yml`, emit a Markdown QA receipt via `--github-summary` plus artifact upload (`qa-receipt-*`, `retention-days: 14`), and aggregate into a required status check job named `ci-policy-gate` (`if: always()`).
- Direct pushes to `main` MUST be blocked by `.github/rulesets/main-ci-policy.json` (`pull_request` rule with `dismiss_stale_reviews_on_push: true`, `required_review_thread_resolution: true`, `required_approving_review_count: 0`, and `ci-policy-gate` required check). Repository settings enforce `default_workflow_permissions: read`, `allow_auto_merge: true`, and `delete_branch_on_merge: true`.
- Unattended PR merging MUST operate exclusively via `.github/workflows/pr-automerge.yml` (`pull_request` event, same-repo non-fork guard via `head.repo.full_name == github.repository`, `head.repo.id == base.repo.id`, and `isCrossRepository == false`, collaborator permission filter, `!draft`, `!hold` disarming, zero checkout, `gh pr merge --auto --squash`). Daily unattended `governance-audit.yml` (`0 2 * * *`) notifies failures via `alert-on-failure` issue reporting.

## Why

Ad-hoc QA checklists rot between releases and tempt agents to rely on static file reads or stale assumptions. Encoding the full 8-matrix catalog, zero-drift checks, honest environment tiers, and hard Naver/temp-dir safety invariants in code turns iterative convergence into a repeatable engineering gate.

## Verification

- `npm run check:qa-governance` verifies SOT/Runbook status, 39-item catalog integrity, 0-drift parity across contracts/schemas/evals/workflows/scripts, and Strict CSP on `site/index.html`.
- `npm run qa:converge -- --profile=ci --strict` executes all `ci` profile runners inside an ephemeral temp directory and verifies clean convergence and zero remnants.
