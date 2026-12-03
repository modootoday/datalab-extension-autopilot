---
id: sot:root/convention-governance
title: "Convention Governance: Naming, Code Cohesion, Git and SemVer"
status: active
created: 2026-12-02T10:59:11Z
updated: 2026-12-03T09:20:00Z
verify:
  - npm run check:governance
  - npm run check:manifests
  - npm run check:skills
rel:
  governs:
    - .editorconfig
    - .gitattributes
    - .gitignore
    - scripts/check-manifests.mjs
    - scripts/check-skills.mjs
    - scripts/release-bump.mjs
    - CHANGELOG.md
---

# Convention Governance: Naming, Code Cohesion, Git and SemVer

## Rule

### 1. 4-Tier Namespace Isolation Convention
Never reuse conflicting names across the `modootoday` plugin ecosystem:
- **Repository**: `modootoday/datalab-extension-autopilot`
- **Marketplace `name`**: `datalab-autopilot` (MUST NOT be `"modootoday"`, which belongs to `modootoday/marketplace`)
- **Builder Plugin `name`**: `datalab-extension-autopilot` (distinct from the generated user runtime plugin `datalab-blog-autopilot`, preventing global namespace drops in Antigravity)
- **Skill Directory Slug**: `skills/blog-autopilot-builder/` (MUST NOT begin with `datalab-`, avoiding `mcp-installer`'s `LEGACY_PREFIX = "datalab-"` scan and 32 connector skills)

### 2. Coding Style & Modern Modularity
- **Runtime**: Pure Node.js `>=22.0.0` ES Modules (`"type": "module"`, `.mjs` extension for all scripts and tests).
- **Exports & Testability**: Separate pure functions from CLI entrypoints (`if (isDirectRun(import.meta.url)) { ... }`). Use JSDoc `@param` / `@returns` annotations on exported functions.
- **Formatting**: 2-space indentation, UTF-8 without BOM (except generated Korean Excel CSV mirrors), LF line endings everywhere except `.ps1` (CRLF), enforced via `.editorconfig` and `.gitattributes`.
- **File Naming**: Lowercase `kebab-case` for all directories, scripts, manifests, references, and specs (`probe-env.mjs`, `phase-0-probe.md`, `architecture-governance.sot.md`).
- **Testing**: Built-in `node:test` and `node:assert/strict` (`tests/*.test.mjs`) with zero third-party test runner bloat.

### 3. Git, PR-Only `main` Policy & Lockstep SemVer Releases
- Default branch is `main`. Direct pushes to `main` are forbidden and blocked by GitHub Branch Ruleset `.github/rulesets/main-ci-policy.json`. Configure `core.precomposeunicode=true`, `core.quotepath=false`, `core.eol=lf`.
- **PR-Only Delivery**: Every change (including releases and reverts) MUST go through a feature branch + PR (`arks switch -c <branch>` -> `arks push -u origin <branch>` -> `arks pr create --base main`), pass 3-OS `ci-policy-gate`, and squash-merge via `.github/workflows/pr-automerge.yml` (attach `hold` label or mark Draft to pause auto-merge).
- Commit messages follow **Conventional Commits**: `<type>(<scope>): <imperative summary>` (`feat`, `fix`, `docs`, `refactor`, `test`, `ci`, `chore`, `spec`), and every logical commit MUST carry an `Arks-Change-Id: chg-<8-16 hex>` trailer.
- **Single-Command Version Lockstep**: Never edit versions across manifests by hand. Always run `npm run release:bump -- <X.Y.Z>`, which atomically updates `package.json`, all 6 multi-host manifests, `templates/datalab-blog-autopilot/` manifests (`template-manifest.json`, `package.json`, host manifests), and `skills/blog-autopilot-builder/SKILL.md` (`metadata.version`), then verify with `npm run check` and update `CHANGELOG.md`.
- Git tags MUST use `vX.Y.Z` format matching `package.json#version`, created strictly on the merged `main` commit after the release PR auto-merges (`arks push origin vX.Y.Z`).

## Why

Consistent naming eliminates subtle cross-client plugin collisions; pure ESM + `node:test` removes build/dependency drift; Conventional Commits and automated lockstep bumping keep releases reproducible across Windows, macOS, and Linux.

## Verification

- `npm run check:manifests` validates namespace separation and exact version parity across `package.json` and all multi-host manifests (plus tag parity on release).
- `npm run check:skills` validates skill slug rules, frontmatter schema, and `locales` parity.
- `npm run check:governance` validates module line limits (`<=250` lines) and zero runtime dependencies.
