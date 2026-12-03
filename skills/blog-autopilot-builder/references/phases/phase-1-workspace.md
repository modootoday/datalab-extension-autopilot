# Phase 1 — Unified Workspace Root, Git, Specfold & State Persistence

Load alongside: [target-layout-and-dod.md](../contracts/target-layout-and-dod.md), [env-and-safety.md](../contracts/env-and-safety.md).

## Execution Steps

1. **Sandbox Boundary Handoff (Codex / Restricted Hosts)**:
   - If `sandboxRestricted === true` or creating `$W` / running `npm install` is blocked by the host sandbox (e.g., Codex `workspace-write` outside `-C <workdir>`), **do NOT fabricate files in a temporary directory without consent**. Give the user a 1-step Korean handoff (re-run with `--add-dir "<W>"` / full workspace access, OR run the printed `mkdir` + `npm install` block in their local terminal) and pause until confirmed.
2. **Create Single Unified Root `$W` & Scaffold v2 Minimal Core Skeleton**:
   - Enforce `Documents/$KR` (if OneDrive/iCloud/Dropbox/Google Drive/`내 드라이브` detected -> Win writable fixed `D:\$KR` else `%USERPROFILE%\$KR` + `WScript.Shell` shortcut at `[Environment]::GetFolderPath('Desktop')` without admin `mklink`; macOS `~/$KR` + Desktop Alias/symlink; Linux `~/$KR` + `xdg-user-dir DESKTOP` symlink).
   - Run the deterministic v2 core scaffolder to create `$P = $W/plugins/datalab-blog-autopilot` (manifests, `governance.json`, fail-closed `hooks/policy-hook-entry.mjs`, core `governance-guard.ts` / `workspace-locator.ts` / `policy-hooks.ts` / minimal stdio `blog-runtime-server.ts`), all 7 sibling user directories (`drafts/`, `board/`, `profiles/`, `reports/`, `docs/`, `backups/`, `.runtime/`), initial `headless-runner.json`, `PAUSE_ALL.json` (`paused: true`), `.datalab-workspace.local.json`, and `~/.datalab-autopilot-workspace.json`. All remaining domain, board, media, ops, rules, skills, agents, and docs layers are user-owned and built in Phases 4–6:
     ```bash
     node "<SKILL_DIR>/scripts/scaffold-workspace.mjs" --workspace "<W>" --runner "<recommendedRunner>" --tier-b "<tierBMode>"
     ```
   - Keep ZERO personal data, credentials, webhook tokens, or lock files inside `$P`.
3. **Persist Confirm 1**:
   ```bash
   node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 0 --key confirm1 --json '<confirm1Json>'
   ```
4. **Initialize Git & Tooling inside `$P`**:
   - Run `git init -b main` and set `core.precomposeunicode=true`, `core.quotepath=false`, `core.eol=lf`.
   - Confirm scaffolded `.editorconfig`, `.gitattributes`, `.gitignore`, `package.json`, and `tsconfig.json` match [target-layout-and-dod.md](../contracts/target-layout-and-dod.md) and block personal/runtime/secret patterns via `git check-ignore`.
   - Install dependencies (`devDeps`: `typescript`, `@types/node`, `@modootoday/specfold`, `eslint`/`oxlint`; `deps`: `@modelcontextprotocol/sdk`, `ajv`, `ajv-formats`, `exceljs`, `docx`, `jszip`, `fast-xml-parser`, `pdfjs-dist`, `exifr`, plus `googleapis` if Google API selected).
5. **Verify Specfold Baseline**:
   - The minimal core skeleton already ships `spec.toml`; verify with `npx --yes @modootoday/specfold@0.7.2 check` (run `init --write` only if `spec.toml` is absent), then record Phase 1 completion via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 1`.
