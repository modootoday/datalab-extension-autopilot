---
id: sot:root/architecture-governance
title: "Architecture Governance: SRP, Modularity and Trust Boundaries"
status: active
created: 2026-12-02T10:59:04Z
updated: 2026-12-03T04:00:00Z
verify:
  - npm run check:governance
  - npm run check:manifests
  - npm run check:templates
rel:
  governs:
    - package.json
    - spec.toml
    - scripts/lib
    - scripts/check-governance.mjs
    - scripts/check-templates.mjs
    - templates/datalab-blog-autopilot/template-manifest.json
    - skills/blog-autopilot-builder/scripts
    - tests
---

# Architecture Governance: SRP, Modularity and Trust Boundaries

## Rule

### 1. Single Responsibility & Modular Layer Boundaries (Hexagonal / Acyclic DAG)
Every directory and executable module in `modootoday/datalab-extension-autopilot` MUST own exactly one architectural responsibility and maintain a strictly acyclic dependency graph:

```mermaid
flowchart LR
  M["Layer 1: Multi-Host Manifests<br/>plugin.json · .claude/.codex/.agents · gemini-extension"]
  S["Layer 2: Progressive Skill Surface<br/>skills/blog-autopilot-builder/SKILL.md + references/"]
  X["Layer 3: Pure-Node Runtime Helpers<br/>skills/.../scripts/{probe-env,state-machine,audit-dod}.mjs"]
  G["Layer 4: Governance & Release CI<br/>scripts/{lib,check-*,release-bump}.mjs + .github/workflows/"]
  D["Layer 5: Specfold SSOT & Evals<br/>.spec/{sot,adr,runbook}/ + tests/ + evals/"]
  M --> S --> X
  G --> M & S & X & D
  D -. "governs & verifies" .-> M & S & X & G
```

- **Pure Core + Injected I/O**: Every `.mjs` module MUST export pure logic functions accepting explicit parameters/dependencies (filesystem, process probes, platform overrides) alongside a thin `isMain` CLI wrapper so unit tests run deterministically on Windows, macOS, and Linux without side effects.
- **Cohesion Cap**: No single `.mjs` module may exceed `250` lines (enforced by `scripts/check-governance.mjs`). Split growing modules by responsibility into `scripts/lib/` or sibling cohesive units rather than adding god-files.
- **Zero Runtime Dependencies**: The builder repository itself MUST maintain `0` runtime `dependencies` in `package.json` and require `0` build step for installation (Node `>=22.0.0` native ESM only). This keeps installation instant across all AI clients and preserves compatibility with `modootoday/marketplace`.

### 2. Trust-Boundary Isolation from `modootoday/datalab-extension-mcp`
- This repository is an **optional local automation builder** physically and legally separated from the zero-egress browser connector (`modootoday/datalab-extension-mcp`). See [[adr:root/20261202105916]].
- Never vendor, fork, or bundle `@modootoday/datalab-extension-mcp` source code or credentials inside this repo. Delegate connector setup to the official command (`npx -y @modootoday/datalab-extension-mcp install`) or fall back cleanly to local Office mode.
- The builder plugin MUST separate its generated runtime workspace (`$W = ~/데이터랩툴즈`, avoiding OneDrive/iCloud/Dropbox/Google Drive) into Git-tracked code (`$P = $W/plugins/datalab-blog-autopilot`) vs untracked personal data (`drafts/`, `board/`, `profiles/`, `reports/`, `backups/`, `.runtime/`).

### 3. Phased Evolution Contract (v1 -> v2)
- **v1 (`0.1.x`)**: Progressive-disclosure instruction builder + 10 canonical Draft 2020-12 JSON Schemas (`references/schemas/*.schema.json` covering governance, locks/session-lock/pending-ops, headless runner, cycle receipts, browser binding, profile, draft meta, notify secrets, pending board patch, and fact ledger) + zero-dependency Node verification/probing helpers (`scripts/{probe-env,state-machine,audit-dod}.mjs`, `scripts/lib/{audit-checks,audit-config-checks,probe-helpers,social-checks}.mjs`).
- **v2 (`0.2.x+`, Active — Minimal Core Skeleton Only)**: Deterministic minimal core skeleton under `templates/datalab-blog-autopilot/` (`ownership: "core-skeleton-only"`, `<= 30` files: multi-host manifests, non-secret `governance.json`, fail-closed `hooks/policy-hook-entry.mjs`, core `PreToolUse`/`Stop` `governance-guard.ts` + `policy-hooks.ts`, `workspace-locator.ts`, and minimal stdio `blog-runtime-server.ts` seam). Scaffolded via `skills/blog-autopilot-builder/scripts/scaffold-workspace.mjs` (`--upgrade-safe` preserves all user-owned layers) and verified in CI via `scripts/check-templates.mjs`. All user-facing rules, skills, agents, docs, and domain/board/media/ops modules remain user-owned and maintained outside the core template.

## Why

Monolithic prompts and tightly coupled scripts degrade rapidly under AI-assisted maintenance: context windows overflow, edits trigger silent regressions in unrelated hosts, and mixing host-mutating builders with zero-egress MCP connectors puts store/registry compliance at risk. Strict SRP boundaries, zero-dependency pure-Node modules, and explicit trust-boundary separation maximize long-term maintainability for both humans and AI agents.

## Verification

- `npm run check:governance` verifies module line caps (`<=250` lines), zero runtime `dependencies`, required governance SOT presence, and absence of secret/internal leaks.
- `npm run check:manifests` verifies all 6 multi-host manifests stay synchronized and valid.
- `npm test` runs cross-OS deterministic unit tests against every script module.
