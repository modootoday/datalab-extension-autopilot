---
id: adr:root/20261202105916
title: Separate datalab-extension-autopilot from datalab-extension-mcp
status: active
created: 2026-12-02T10:59:16Z
updated: 2026-12-02T11:00:00Z
rel:
  governs:
    - plugin.json
    - .claude-plugin/marketplace.json
    - .agents/plugins/marketplace.json
    - gemini-extension.json
---

# Separate datalab-extension-autopilot from datalab-extension-mcp

## Context

We designed an interactive cross-OS builder (`datalab-blog-autopilot` v4 spec) that probes local environments, runs `npm install`, creates a unified workspace (`~/데이터랩툴즈`), configures multi-client MCP entries, and optionally registers OS schedulers. Hosting this builder inside `modootoday/datalab-extension-mcp` was evaluated and rejected based on verified repository constraints:

1. `modootoday/datalab-extension-mcp` is a generated mirror repository whose workflows and files are replaced on every connector release (`v1.19.x`).
2. `scripts/check-manifests.mjs` enforces `DENIED_KEYS` banning hooks/agents/commands/env and lockstep tagging across 12 files, while `scripts/check-installed-tree.mjs` enforces a 0-dependency single-package npm tarball.
3. The connector's public security posture on npm provenance, the Official MCP Registry, `.mcpb`, and Chrome Web Store promises zero egress, zero credentials, and browser-gated actions only. Adding OS persistence and host-config writers to that repository contaminates its audit surface.
4. Both `modootoday/datalab-extension-mcp` and `modootoday/marketplace` currently claim Claude Code marketplace `"name": "modootoday"`, and Gemini CLI ignores `plugins/*/` subdirectories.

## Decision

Host the meta-plugin builder in a dedicated public repository: **`modootoday/datalab-extension-autopilot`**.

- Use unique identifiers across all 4 namespace tiers (repo `datalab-extension-autopilot`, marketplace `datalab-autopilot`, builder plugin `datalab-extension-autopilot`, generated runtime plugin `datalab-blog-autopilot`, skill slug `blog-autopilot-builder`).
- Keep the builder repository zero-dependency pure Node 22 ESM with root manifests for Claude Code, Codex CLI, Gemini CLI, and Antigravity.
- Connect from `modootoday/datalab-extension-mcp` exclusively via opt-in documentation links (`mcp.datalab.tools/guides/`) so security boundaries remain cleanly isolated.

## Consequences

- **Positive**: Zero risk of connector release overwrites or MCP Registry / Chrome Web Store compliance collateral; independent SemVer cadence; 1-command Gemini CLI root install; clean Claude/Codex marketplace registration without `"modootoday"` collisions; room to host v2 scaffold templates and `upgrade:safe` releases in the same repo.
- **Trade-off**: Users who install only `@modootoday/datalab-extension-mcp` must opt in via one extra install command or guide link to add `datalab-extension-autopilot`. This is an intentional trust-boundary feature rather than a drawback.
