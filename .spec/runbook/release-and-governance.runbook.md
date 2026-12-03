---
id: runbook:root/release-and-governance
title: "Release, Version Sync and Governance Audit Runbook"
status: active
created: 2026-12-02T10:59:18Z
updated: 2026-12-03T09:20:00Z
rel:
  governs:
    - scripts/release-bump.mjs
    - .github/workflows/ci.yml
    - .github/workflows/release.yml
    - .github/workflows/governance-audit.yml
---

# Release, Version Sync and Governance Audit Runbook

## When to use

Use this runbook whenever cutting a new SemVer release (`vX.Y.Z`), synchronizing versions across all multi-host manifests, auditing Specfold/governance compliance, or rolling back a faulty release.

## Steps

### 1. Pre-Release Governance & Quality Gate
1. Confirm clean working tree on synced `main`: `arks status -s`.
2. Run Specfold context and integrity check: `npx @modootoday/specfold check`.
3. Run the full automated gate (incl. `check:qa-governance` and `check:ci-policy`): `npm run check` (runs `check:manifests`, `check:skills`, `check:governance`, `check:public-surface`, `check:templates`, `check:qa-governance`, `check:ci-policy`, `node --test`, and `check:spec`).
4. Run strict QA convergence verification (`[[runbook:root/iterative-qa-convergence]]`): `npm run qa:converge -- --profile=ci --strict`.

### 2. Deterministic Version Bump & Changelog
1. Create a release branch: `arks switch -c release/v<X.Y.Z>`.
2. Bump all manifests and `SKILL.md` atomically:
   ```bash
   npm run release:bump -- <X.Y.Z>
   ```
3. Update `CHANGELOG.md` with user-visible changes under `## [X.Y.Z] - YYYY-MM-DD`.
4. Re-run `npm run check` and `node scripts/check-manifests.mjs --tag v<X.Y.Z>` to prove tag parity.

### 3. PR Auto-Merge, Tag & Automated GitHub Release
1. Commit on the release branch and open a PR (`main` rejects direct pushes via `main-ci-policy` ruleset):
   ```bash
   arks add -A
   arks commit -m "chore(release): v<X.Y.Z>" -m "Arks-Change-Id: chg-<12-hex>"
   arks push -u origin release/v<X.Y.Z>
   arks pr create --base main --title "chore(release): v<X.Y.Z>" --body "Release v<X.Y.Z>"
   ```
2. Wait for `ci-policy-gate` (3-OS matrix) and `.github/workflows/pr-automerge.yml` to squash-merge the release PR into `main` (attach `hold` label only if intentionally pausing merge).
3. Sync `main`, create the annotated tag on the merged commit, and push the tag:
   ```bash
   arks switch main && arks pull --ff-only origin main
   arks tag -a "v<X.Y.Z>" -m "Release v<X.Y.Z>"
   arks push origin "v<X.Y.Z>"
   ```
4. `.github/workflows/release.yml` automatically validates the tag against all manifests, runs cross-OS tests + Specfold check, builds portable `.tar.gz`/`.zip` archives + `SHA256SUMS.txt`, and publishes the GitHub Release.

## Rollback

1. **Pre-PR / Pre-merge mistake**: Amend or close the unmerged release PR (`arks pr close <PR>`) without touching `main`.
2. **Post-release regression**: Never force-push or mutate `main` or published tags. Revert offending commits on a `revert/<scope>` branch via `arks revert <sha>` + `arks pr create --base main`, bump patch version (`npm run release:bump -- <X.Y.Z+1>`) through Steps 1–3 once merged, mark the broken GitHub Release as pre-release/deprecated with a note, and publish the patch tag from `main`.
