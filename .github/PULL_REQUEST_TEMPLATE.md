## Summary
- What changed and why:

## Specfold & 5-Pillar Governance Checklist
- [ ] **Specfold**: Ran `npx @modootoday/specfold@0.7.2 context <path>` and updated `.spec/` if rules/contracts changed (`npx @modootoday/specfold@0.7.2 check` exits `0`).
- [ ] **Architecture (SRP & Zero-Dep)**: Every modified `.mjs` module stays single-responsibility (`<=250` lines), zero runtime `dependencies` added, and trust boundary with `datalab-extension-mcp` preserved.
- [ ] **Agent**: `AGENTS.md <= 6,000 B`, `SKILL.md <= 180 lines`, progressive disclosure preserved, and `evals/` updated if triggers or checkpoints changed.
- [ ] **Human**: Draft-only guarantee, default `PAUSED` schedules, `Confirm 1/2/3` stops, and natural Korean user copy preserved.
- [ ] **Persona & Public Surface**: `npm run check:public-surface` passes (jargon-free README/prompts, upfront 3,300 KRW pass transparency, valid links, zero local paths, `P1`–`P5` evals intact).
- [ ] **Convention**: 4-tier namespace isolation intact, Conventional Commits + `Arks-Change-Id` trailer used, and versions updated only via `npm run release:bump`.
- [ ] **PR-Only CI & Auto-Merge**: Direct push to `main` avoided; 3-OS `ci-policy-gate` expected green; attach `hold` label or convert to Draft if `.github/workflows/pr-automerge.yml` squash auto-merge should pause.

## Verification Evidence
- `npm run check` exit code (includes `check:qa-governance`, `check:ci-policy`, `test`, `check:spec`):
- Additional OS / host tests run:
