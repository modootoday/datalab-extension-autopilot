# Phase 3 — Specfold Source-of-Truth Specification

Load alongside: [architecture-mermaids.md](../contracts/architecture-mermaids.md), [target-layout-and-dod.md](../contracts/target-layout-and-dod.md).

## Execution Steps

1. **Create 6 SOTs under `$P/.spec/sot/`** using `npx spec new sot ... --write`:
   - Embed all **7 verified Mermaid diagrams (`M1`–`M7`)** verbatim from [architecture-mermaids.md](../contracts/architecture-mermaids.md) across the governing SOTs (`architecture-and-tiers`, `production-and-ingest`, `media-engine-priority`, `board-and-governance`, `weekly-and-ops-cadence`, `lifecycle-and-rollback`).
2. **Create ADRs & 4 Runbooks**:
   - Record key architectural decisions (single `$W` cloud-avoidance, P0 local media forced, dual MCP guard, local Office fallback) under `$P/.spec/adr/`.
   - Author 4 operational runbooks under `$P/.spec/runbook/` (`bootstrap-and-install`, `weekly-production-and-review`, `ops-reporting-and-adoption`, `rollback-and-pc-migration`).
3. **Verify Specfold Integrity**:
   - Run `npx spec check` and confirm **0 errors**.
   - Persist Phase 3 completion via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 3`.
