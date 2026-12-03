---
id: runbook:root/release-and-governance
title: "Release, Version Sync and Governance Audit Runbook"
status: active
created: 2026-12-02T10:59:18Z
updated: 2026-12-02T11:00:00Z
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
1. Confirm clean working tree on `main`: `git status --short`.
2. Run Specfold context and integrity check: `npx @modootoday/specfold check`.
3. Run the full automated gate (incl. `check:qa-governance`): `npm run check` (runs `check:manifests`, `check:skills`, `check:governance`, `check:public-surface`, `check:templates`, `check:qa-governance`, `node --test`, and `check:spec`).
4. Run strict QA convergence verification (`[[runbook:root/iterative-qa-convergence]]`): `npm run qa:converge -- --profile=ci --strict`.

### 2. Deterministic Version Bump & Changelog
1. Bump all manifests and `SKILL.md` atomically:
   ```bash
   npm run release:bump -- <X.Y.Z>
   ```
2. Update `CHANGELOG.md` with user-visible changes under `## [X.Y.Z] - YYYY-MM-DD`.
3. Re-run `npm run check` and `node scripts/check-manifests.mjs --tag v<X.Y.Z>` to prove tag parity.

### 3. Commit, Tag & Automated GitHub Release
1. Commit with Conventional Commit format:
   ```bash
   git add -A
   git commit -m "chore(release): v<X.Y.Z>"
   git tag -a "v<X.Y.Z>" -m "Release v<X.Y.Z>"
   git push origin main --follow-tags
   ```
2. `.github/workflows/release.yml` automatically validates the tag against all manifests, runs cross-OS tests + Specfold check, builds portable `.tar.gz`/`.zip` archives + `SHA256SUMS.txt`, and publishes the GitHub Release.

## Rollback

1. **Pre-push mistake**: Undo tag and commit locally (`git tag -d v<X.Y.Z> && git reset --soft HEAD~1`).
2. **Post-release regression**: Never force-push or mutate published tags. Revert offending commits via `git revert <sha>`, bump patch version (`npm run release:bump -- <X.Y.Z+1>`), mark the broken GitHub Release as pre-release/deprecated with a note, and publish the patch release through Steps 1–3.
