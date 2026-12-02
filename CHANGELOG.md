# Changelog

All notable changes to `modootoday/datalab-extension-autopilot` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-02

### Added
- Specfold-first 5-pillar governance SOTs (`architecture-governance`, `agent-governance`, `human-governance`, `persona-journey-governance`, `convention-governance`), `builder-distribution` SOT, ADR-0001, and `release-and-governance` Runbook.
- 6 synchronized multi-host manifests (`plugin.json`, `.claude-plugin/{plugin,marketplace}.json`, `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json`, `gemini-extension.json`) with 4-tier namespace isolation and strict zero-warning host validation.
- Progressive-disclosure `skills/blog-autopilot-builder/` package (`SKILL.md`, `references/phases/phase-0..6.md`, `references/contracts/*.md`, `references/interviews.ko.md`) decomposed losslessly from v4 Hybrid SSOT.
- Zero-dependency pure-Node helper scripts (`probe-env.mjs`, `state-machine.mjs`, `audit-dod.mjs`) and repository governance/public-surface/release scripts (`check-manifests.mjs`, `check-skills.mjs`, `check-governance.mjs`, `check-public-surface.mjs`, `check-staged-links.mjs`, `release-bump.mjs`).
- Consumer-first `README.md` with 1-line AI copy-paste setup prompt, upfront 3,300 KRW pass disclosure, `CODE_OF_CONDUCT.md`, Cross-OS `node --test` unit tests (7 suites), 7 `P1`–`P5` behavioral regression `evals/`, and GitHub Actions CI/CD + two-stage release workflows.
