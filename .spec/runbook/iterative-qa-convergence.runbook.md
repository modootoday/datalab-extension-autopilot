---
id: runbook:root/iterative-qa-convergence
title: "Iterative Full-Architecture QA & Convergence Runbook"
status: active
created: 2026-12-03T08:20:00Z
updated: 2026-12-03T08:50:00Z
rel:
  governs:
    - qa/verification-catalog.json
    - qa/ci-policy.json
    - .github/rulesets/main-ci-policy.json
    - .github/workflows/ci-policy-reusable.yml
    - .github/workflows/ci.yml
    - .github/workflows/governance-audit.yml
    - .github/workflows/pr-automerge.yml
    - scripts/qa-converge.mjs
    - scripts/check-ci-policy.mjs
---

# Iterative Full-Architecture QA & Convergence Runbook

## When to use

Run this procedure before major/patch releases, after modifying builder contracts/schemas/scripts, or whenever executing a full iterative QA sweep (`Pass 1 -> Audit -> Fix -> Pass N`). Governed by [[sot:root/verification-convergence-governance]].

## Steps

### 1. Deterministic CI Convergence (`ci` Profile)
1. Validate catalog parity against live contracts, schemas, evals, workflows, and core scripts:
   ```bash
   npm run check:qa-governance
   ```
2. Run all deterministic CI convergence runners strictly inside ephemeral temp storage:
   ```bash
   npm run qa:converge -- --profile=ci --strict --json
   ```
   Every `ci`-tier catalog item MUST report `VERIFIED` and `cleanedUp: true`.

### 2. Local Media & HTTP Verification (`local-full` Profile)
```bash
npm run qa:converge -- --profile=local-full
```
- Proves local `ffmpeg`/`ffprobe`/`magick` pipelines and `127.0.0.1` HTTP static asset serving when installed; reports `SKIPPED_ENV_UNAVAILABLE` transparently where binaries are absent.

### 3. Live Connected Pass-N Convergence Loop (`live-connected` Profile)
1. Ensure `@modootoday/datalab-extension-mcp` is paired with an active sandbox/test draft tab whose title starts with `"[QA 테스트]"` (`assertQaDraftTitle` aborts otherwise).
2. Run `Pass 1` (`npm run qa:converge -- --profile=live-connected --allow-live-whale` plus full Phase 1–6 & 10-eval grading).
3. Remediate every discovered defect Specfold-first, obtain independent read-only verifier approval (`VERDICT: PASS (P0: 0 | P1: 0)`), and re-run `Pass N+1` until `unverifiedCount === 0`, `openDefects === 0`, and `newChangesInLastPass === 0`.

### 4. Unattended PR-Managed CI Policy & Branch Ruleset Adoption
1. Validate policy SSOT, SHA pinning, least-privilege permissions, PR auto-merge guards, and caller wiring locally:
   ```bash
   npm run check:ci-policy
   ```
2. Configure repository auto-merge, least-privilege workflow token defaults, and `main-ci-policy` ruleset (idempotent):
   ```bash
   gh api --method PATCH repos/modootoday/datalab-extension-autopilot -F allow_auto_merge=true -F delete_branch_on_merge=true -F allow_update_branch=true
   gh api --method PUT repos/modootoday/datalab-extension-autopilot/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
   gh api --method POST repos/modootoday/datalab-extension-autopilot/rulesets --input .github/rulesets/main-ci-policy.json
   # To update existing ruleset: gh api --method PUT repos/modootoday/datalab-extension-autopilot/rulesets/<RULESET_ID> --input .github/rulesets/main-ci-policy.json
   ```
3. Unattended PR workflow: branch via `arks switch -c <branch>`, push via `arks push -u origin <branch>`, and open PR via `arks pr create --base main`. `pr-automerge.yml` arms native squash auto-merge unless the `hold` label is attached; once `ci-policy-gate` passes across all 3 OSes (`qa-receipt-*` uploaded), GitHub merges and deletes the branch automatically.

## Rollback

If `check:qa-governance` fails due to a newly added contract, schema, eval, workflow, or script, register the item in `qa/verification-catalog.json` alongside its runner rather than disabling the gate.
