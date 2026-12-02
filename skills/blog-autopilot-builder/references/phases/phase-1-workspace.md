# Phase 1 — Unified Workspace Root, Git, Specfold & State Persistence

Load alongside: [target-layout-and-dod.md](../contracts/target-layout-and-dod.md), [env-and-safety.md](../contracts/env-and-safety.md).

## Execution Steps

1. **Create Single Unified Root `$W`**:
   - Enforce `Documents/$KR` (if OneDrive/iCloud/Dropbox/Google Drive detected -> Win `D:\$KR` else `%USERPROFILE%\$KR` + `WScript.Shell` Desktop `$KR.lnk` without admin `mklink`; macOS `~/$KR` + Desktop Alias/symlink; Linux `~/$KR` + `xdg-user-dir DESKTOP` symlink).
   - Create `$P = $W/plugins/datalab-blog-autopilot` and sibling user directories: `drafts/`, `board/`, `profiles/`, `reports/`, `docs/`, `backups/`, `.runtime/`.
   - Keep ZERO personal data, credentials, or lock files inside `$P`.
2. **Persist Confirm 1**:
   ```bash
   node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 0 --key confirm1 --json '<confirm1Json>'
   ```
3. **Initialize Git & Tooling inside `$P`**:
   - Run `git init -b main` and set `core.precomposeunicode=true`, `core.quotepath=false`, `core.eol=lf`.
   - Write `.editorconfig`, `.gitattributes`, `.gitignore` (matching [target-layout-and-dod.md](../contracts/target-layout-and-dod.md)), `package.json` (`"type": "module"`, Node `>=20.11`, TS `strict: true`, `NodeNext`, `.js` imports), and `tsconfig.json`.
   - Verify `.gitignore` blocks personal/runtime patterns via `git check-ignore`.
   - Install dependencies (`devDeps`: `typescript`, `@types/node`, `@modootoday/specfold`, `eslint`/`oxlint`; `deps`: `ajv`, `ajv-formats`, `exceljs`, `docx`, `jszip`, `fast-xml-parser`, `pdfjs-dist`, plus `googleapis` if Google API selected).
4. **Initialize Specfold**:
   - Run `npx spec --help && npx spec init --write`, conform `spec.toml`, and record Phase 1 completion via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 1`.
