# Phase 1 — Unified Workspace Root, Git, Specfold & State Persistence

Load alongside: [target-layout-and-dod.md](../contracts/target-layout-and-dod.md), [env-and-safety.md](../contracts/env-and-safety.md).

## Execution Steps

1. **Sandbox Boundary Handoff (Codex / Restricted Hosts)**:
   - If `sandboxRestricted === true` or creating `$W` / running `npm install` is blocked by the host sandbox (e.g., Codex `workspace-write` outside `-C <workdir>`), **do NOT fabricate files in a temporary directory without consent**. Give the user a 1-step Korean handoff (re-run with `--add-dir "<W>"` / full workspace access, OR run the printed `mkdir` + `npm install` block in their local terminal) and pause until confirmed.
2. **Create Single Unified Root `$W`**:
   - Enforce `Documents/$KR` (if OneDrive/iCloud/Dropbox/Google Drive/`내 드라이브` detected -> Win writable fixed `D:\$KR` else `%USERPROFILE%\$KR` + `WScript.Shell` shortcut at `[Environment]::GetFolderPath('Desktop')` without admin `mklink`; macOS `~/$KR` + Desktop Alias/symlink; Linux `~/$KR` + `xdg-user-dir DESKTOP` symlink).
   - Create `$P = $W/plugins/datalab-blog-autopilot` and all 7 sibling user directories: `drafts/`, `board/`, `profiles/`, `reports/`, `docs/`, `backups/`, `.runtime/`.
   - Keep ZERO personal data, credentials, webhook tokens, or lock files inside `$P`.
3. **Persist Confirm 1 & Workspace Resume Pointer**:
   ```bash
   node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 0 --key confirm1 --json '<confirm1Json>'
   node "<SKILL_DIR>/scripts/state-machine.mjs" pointer --workspace "<W>"
   ```
   - Write `$W/.datalab-workspace.local.json` and initial `$W/.runtime/headless-runner.json` matching [headless-runner.schema.json](../schemas/headless-runner.schema.json) based on Phase 0 `headless.recommendedRunner`.
4. **Initialize Git & Tooling inside `$P`**:
   - Run `git init -b main` and set `core.precomposeunicode=true`, `core.quotepath=false`, `core.eol=lf`.
   - Write `.editorconfig`, `.gitattributes`, `.gitignore` (matching [target-layout-and-dod.md](../contracts/target-layout-and-dod.md)), `package.json` (`"type": "module"`, Node `>=20.11`, TS `strict: true`, `NodeNext`, `.js` imports), and `tsconfig.json`.
   - Verify `.gitignore` blocks personal/runtime/secret patterns via `git check-ignore`.
   - Install dependencies (`devDeps`: `typescript`, `@types/node`, `@modootoday/specfold`, `eslint`/`oxlint`; `deps`: `@modelcontextprotocol/sdk`, `ajv`, `ajv-formats`, `exceljs`, `docx`, `jszip`, `fast-xml-parser`, `pdfjs-dist`, `exifr`, plus `googleapis` if Google API selected).
5. **Initialize Specfold**:
   - Run `npx spec --help && npx spec init --write`, conform `spec.toml`, and record Phase 1 completion via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 1`.
