---
id: sot:root/builder-distribution
title: "Multi-Host Distribution and Progressive-Disclosure Builder Contract"
status: active
created: 2026-12-02T10:59:14Z
updated: 2026-12-03T04:00:00Z
verify:
  - npm run check:manifests
  - npm run check:skills
  - npm test
rel:
  governs:
    - plugin.json
    - .claude-plugin/plugin.json
    - .claude-plugin/marketplace.json
    - .codex-plugin/plugin.json
    - .agents/plugins/marketplace.json
    - gemini-extension.json
    - GEMINI.md
    - assets
    - skills/blog-autopilot-builder/SKILL.md
    - scripts/check-staged-links.mjs
---

# Multi-Host Distribution and Progressive-Disclosure Builder Contract

## Rule

### 1. Multi-Host Root Manifest Parity
Every supported AI host reads its native manifest directly from the repository root with identical `version` and non-colliding identifiers:
- **Agent Plugins / Antigravity**: root `plugin.json` (`$schema: https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`, `name: "datalab-extension-autopilot"`, omitting redundant `"skills"` and `.antigravity-plugin/plugin.json` so `agy plugin validate --strict` passes with zero precedence warnings).
- **Claude Code**: `.claude-plugin/plugin.json` (`skills: "./skills/"`) + `.claude-plugin/marketplace.json` (`name: "datalab-autopilot"`, `plugins[0].source: "./"`).
- **ChatGPT Desktop (Codex tab) / Codex CLI**: `.codex-plugin/plugin.json` (`skills: "./skills/"` + `interface` displayName/logo/composerIcon/defaultPrompt) + `.agents/plugins/marketplace.json` adhering to Codex schema (`interface.displayName`, `source: { source: "local", path: "./" }`, `policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" }`).
- **Gemini CLI**: `gemini-extension.json` (`contextFileName: "GEMINI.md"`) + thin `GEMINI.md` pointer at repository root enabling direct `gemini extensions install https://github.com/modootoday/datalab-extension-autopilot --auto-update --consent`.

### 2. Zero-Hook Root Manifest Contract
The builder repository itself MUST NOT declare host-level `hooks` or `mcpServers` in its root install manifests (`plugin.json`, `.claude-plugin/*`, `gemini-extension.json`, etc.). All deterministic probing and auditing runs via explicit user-approved `skills/blog-autopilot-builder/scripts/*.mjs` (`metadata.approval: scripts`). Host-specific runtime hooks and MCP servers are generated ONLY inside the user's built `$P = $W/plugins/datalab-blog-autopilot` bundle after `Confirm 1/2`.

### 3. Progressive-Disclosure Skill Contract
- `skills/blog-autopilot-builder/SKILL.md` frontmatter MUST conform to `modootoday/marketplace/schema/skill-metadata.v1.json`:
  - `name: blog-autopilot-builder`
  - Pure ASCII English `description` (`>=40` chars, explicit `Use when` trigger + `Not for` negative boundary)
  - `metadata.tier: free`, `level: L5`, `domain: agent-workflow`, `install: optional`, `approval: scripts`, `locales: [ko]`
  - `metadata.requires`: `{ bin: [node, git] }` (do NOT hard-require `mcp: [datalab]` so Day-0 offline fallback works)
- All 137 domain invariants from the v4 Hybrid SSOT specification MUST be preserved across `references/phases/phase-0..6.md`, `references/contracts/*.md`, and `references/interviews.ko.md` with zero broken relative links, complemented by the deterministic v2 starter bundle under `templates/datalab-blog-autopilot/` included in release archives and `package.json#files`.

## Why

Different AI hosts enforce incompatible manifest schemas (especially Codex `source`/`policy`, Gemini root-only extensions, and Claude marketplace slug uniqueness). Declaring clean, hook-free root manifests while concentrating logic into progressive-disclosure skills and pure-Node scripts guarantees reliable 1-command installation across every host.

## Verification

- `npm run check:manifests` validates all 6 root manifests and Codex marketplace schema.
- `npm run check:skills` validates frontmatter schema, `SKILL.md <= 180 lines`, `locales: [ko]` parity, and all relative markdown links.
- `npm test` validates `probe-env.mjs`, `state-machine.mjs`, and `audit-dod.mjs`.
