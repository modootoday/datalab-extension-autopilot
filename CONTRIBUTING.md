# Contributing to `datalab-extension-autopilot`

This repository uses **Specfold-first governance** to keep human and AI-assisted changes predictable, modular, and regression-free.

## Before You Edit

1. Inspect governing contracts for the paths you plan to touch:
   ```bash
   npx @modootoday/specfold@0.7.2 context <path>
   ```
2. If you change a governance rule, manifest schema, or phase contract, inspect impact:
   ```bash
   npx @modootoday/specfold@0.7.2 graph impact <doc-id>
   ```
3. Follow the 5-Pillar Governance rules under `.spec/sot/`:
   - Keep every `.mjs` module single-responsibility and `<= 250` lines.
   - Keep root `package.json` at `0` runtime `dependencies`.
   - Keep `AGENTS.md <= 6,000 B` and `skills/blog-autopilot-builder/SKILL.md <= 180 lines`.
   - Keep public landing docs and `suggestedPrompts` jargon-free (`npm run check:public-surface`).
   - Never add `hooks`, `agents`, `env`, or `mcpServers` to root install manifests.
   - Keep `templates/datalab-blog-autopilot/` minimal (`ownership: "core-skeleton-only"`, `<= 30` files, `<= 250` lines per `.ts`/`.mjs` module) and pass `npm run check:templates`.
   - Never modify version fields by hand; use `npm run release:bump -- <X.Y.Z>`.

## Commit & PR Checklist

- **PR-Only `main` Policy**: Direct pushes to `main` are blocked by `main-ci-policy` ruleset. Always branch via `arks switch -c <branch>`, push via `arks push -u origin <branch>`, and open a PR (`arks pr create --base main`).
- Use Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `docs: ...`, `spec: ...`, `ci: ...`) and attach one `Arks-Change-Id: chg-<8-16 hex>` trailer per logical commit.
- Run `npm run check` locally and confirm `exit 0`.
- Update `evals/` when changing `SKILL.md` triggers or checkpoint behavior.
- Fill out all sections of `.github/PULL_REQUEST_TEMPLATE.md`. After opening the PR, `.github/workflows/pr-automerge.yml` arms squash auto-merge once 3-OS `ci-policy-gate` passes (attach `hold` label or keep as Draft to pause auto-merge).
