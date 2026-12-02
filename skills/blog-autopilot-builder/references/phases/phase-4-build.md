# Phase 4 — Build-First Implementation & Plugin Bundle Assembly

Load alongside: [governance-hooks-agents.md](../contracts/governance-hooks-agents.md), [board-office-docs.md](../contracts/board-office-docs.md), [ops-8-domains.md](../contracts/ops-8-domains.md), [lifecycle-installer-mcp.md](../contracts/lifecycle-installer-mcp.md), [cognitive-legal-media.md](../contracts/cognitive-legal-media.md), [target-layout-and-dod.md](../contracts/target-layout-and-dod.md).

## Execution Steps

1. **Implement All `$P/src/` TypeScript Modules**:
   - `platform/`: `workspace-locator`, `path-unicode`, `font-resolver`, `magick-resolver`, `gui-operator`, `client-detector`, `scheduler-installer`, `browser-profile-binder`.
   - `domain/`: `schemas`, `governance-resolver`, `fact-crosscheck`, `compliance-guard`, `human-error-catalog`, `idea-incubator`, `angle-selector`, `intent-mapper`, `meaning-synthesizer`, `hook-architect`, `narrative-arc`, `prosody-ai-linter`, `creator-memory`, `reflection-evolver`, `cas-state`, `preflight-linter`, `decision-value`, `untrusted-envelope`, `receipt-validator`.
   - `ops/`: all 8 modules (`report-generator`, `trend-radar`, `content-decay-auditor`, `cluster-hygiene`, `monetization-advisor`, `community-digest`, `competitor-radar`, `ops-health-auditor`).
   - `ingest/`, `adapters/` (`control-plane`, `google-workspace`, `local-office`, `notify`, `datalab`), `media/`, `runtime/`, `migrations/`, `hooks/policy-hooks.ts`, `mcp/blog-runtime-server.ts`, and `cli/`.
2. **Pass `npm run build` FIRST**:
   - Compile TypeScript (`strict: true`, `NodeNext`) to `$P/dist/` and verify 0 compiler errors before assembling bundle metadata.
3. **Assemble Installable Plugin Bundle in `$P`**:
   - Create `assets/logo.svg` (`128+`, transparent, 10% padding), `assets/fonts/` (OFL CJK font), `assets/audio/` (allowlisted BGM), and `templates/`.
   - Create `plugin.json` (`name="datalab-blog-autopilot"`, allowed top-level fields only, 3 natural Korean `suggestedPrompts`), `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json` (with `skills: "./skills/"` and `interface.defaultPrompt` for ChatGPT Desktop Codex tab & Codex CLI), `mcp_config.json` (`$MCP`), CWD-independent `hooks.json` + `hooks/policy-hook-entry.mjs` (`pathToFileURL(realpathSync(p))` -> `dist/hooks/policy-hooks.js`), and `governance.json`.
   - Emit host-aware hook templates respecting per-client differences (Claude `PreToolUse`, Antigravity `call_mcp_tool|run_command`, Codex `/hooks` trust notice, Gemini CLI skill-only warning) while enforcing ALL core safety rules inside `$MCP` and `src/adapters/`.
   - Create `rules/AGENTS.md` (plain MD, `<=6,000B`) + 9 rules (`<=24,000B`, total `alwaysOn <= 6,000` CJK-weighted tokens), 11 skills under `skills/`, and 5 SoD agents under `agents/`.
4. **Verify Governance Audit**:
   - Run `npm run governance:audit` and persist Phase 4 via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 4`.
