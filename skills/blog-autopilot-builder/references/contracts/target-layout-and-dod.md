# Unified Workspace Layout & 14 Definition-of-Done Gates

## 1. Unified Workspace Blueprint (`$W` & `$P`)

```text
$W/                                   # Single unified root (Documents/$KR | cloud-avoid D:\$KR or ~/$KR)
|-- plugins/datalab-blog-autopilot/   # [$P -- Git repo & installable plugin bundle; ZERO personal data]
|   |-- plugin.json                   # name="datalab-blog-autopilot", allowed top-level fields only
|   |-- .claude-plugin/plugin.json, .codex-plugin/plugin.json, mcp_config.json($MCP), hooks.json, governance.json
|   |-- README.md, spec.toml, package.json, tsconfig.json, .editorconfig, .gitattributes, .gitignore
|   |-- assets/                       # logo.svg(128+, transparent, 10% pad), fonts/(OFL CJK), audio/(BGM)
|   |-- templates/                    # board/template.xlsx, USER_GUIDE.md, profile.schema.json, profiles-index.example.json
|   |-- docs/                         # INSTALL_GUIDE.md, TROUBLESHOOTING.md, ROLLBACK_GUIDE.md
|   |-- hooks/policy-hook-entry.mjs   # Zero-dep CWD-independent shim -> dist/hooks/policy-hooks.js
|   |-- rules/(AGENTS.md + 9 .md), skills/(11 dirs), agents/(5 .md), .spec/(6 SOTs w/ 7 Mermaids, ADRs, 4 runbooks)
|   |-- src/                          # platform/, domain/, ops/, ingest/, adapters/, media/, runtime/, migrations/, hooks/, mcp/, cli/
|   \-- tests/                        # Node test runner (compiled dist/tests/*.test.js)
|-- drafts/<YYYYMMDD>-<SLUG>/         # _meta.json(economicRelation), _inbox/, research/, docs/, outputs/
|-- board/                            # $KB.xlsx, .mirror/*.csv, .migration-ledger.json
|-- profiles/<blogId>/                # browser-binding.json, rev-*, runtime/controller.lock.json, memory/post-memory.jsonl, sparks/spark-ledger.json, voice-feedback.jsonl, runs/
|-- reports/, docs/(USER_GUIDE.{md,docx}), backups/, .runtime/(bootstrap-state.json + locks/probes), .datalab-workspace.local.json
```

- **Dependencies**: `devDeps(typescript, @types/node, @modootoday/specfold, eslint/oxlint)`; `deps(ajv, ajv-formats, exceljs, docx, jszip, fast-xml-parser, pdfjs-dist; googleapis if Google API)`.
- **Required `.gitignore` inside `$P`**: `drafts/*`, `profiles/*`, `reports/*`, `board/*.xlsx`, `board/*.csv`, `board/*.ods`, `board/*.odt`, `board/.mirror/`, `board/.migration-ledger.json`, `docs/USER_GUIDE.docx`, `~$*`, `.~lock.*`, `*.icloud`, `*.numbers`, `*.pages`, `.DS_Store`, `Thumbs.db`, `.runtime/`, `.mcp.local.json`, `.datalab-workspace.local.json`, `backups/`, `.env*`, `*.pem`, `*.key`, `*credentials*.json`, `*token*.json`, `node_modules/`, `dist/`.

## 2. Definition of Done (14 Predicate Gates)

### Core Pass (`CORE_PLUGIN_PASS` — 100% Mandatory)
- [ ] 1. Single `$W` hosts `$P` + sibling user dirs; `resolveWorkspaceRoot()` verified; 0 personal files in `$P`.
- [ ] 2. `npm run doctor` reports all 10 environment probes accurately.
- [ ] 3. Git (`precomposeunicode`/`quotepath`/`eol=lf`), `v0.1.0-plugin` tag, `.gitignore` + `secret:scan` verified.
- [ ] 4. `npx spec check` 0 errors; 6 SOTs (7 Mermaids); `governance:audit` (`<=24000B`, `alwaysOn<=6000` CJK tok) PASS.
- [ ] 5. Hard safety boundaries + cross-check/7 cognitive/KFTC/YMYL/privacy + 8 ops domains PASS.
- [ ] 6. `npm run check` (all 15 test suites) 100% PASS.
- [ ] 7. 6 hooks + `$MCP` (`stdio` + `127.0.0.1` HTTP + `prompts/list` + `resources/list` + dual guard) verified.
- [ ] 8. Phase 5.5: `plugin:install-clients` + `plugin:verify-clients` live handshake + `uninstall-clients` restore + 1-line Korean test prompt verified.
- [ ] 9. P0 local media + ASCII staging + P1 `$DL` signed probe fallback verified.
- [ ] 10. `$DL` 19 capability groups dynamic registry + `media-stager.ts` + `doctor --live` drift probe verified.
- [ ] 11. `weekly-queue`, Tab 5 `adopt` promotion, Google CAS/Docs tabs/`activeMachineId`, Cross-OS Office fallback + `board:migrate-to-google` dry-run verified.
- [ ] 12. Scheduler (default `PAUSED`)/wake-check/notifier/`PAUSE_ALL`/telemetry/`human-error-catalog`/`upgrade:safe`/`maintenance:prune`/`backup:export|restore` + 3 Korean docs + `ROLLBACK_GUIDE.md` verified.

### Live External Gates (`LIVE_CONNECTED_GATES`)
- [ ] 13. **Browser + DataLab linked**: `rev-0001` & `browser-binding.json` onboarded *(else `BOOTSTRAP_PARTIAL_PENDING_BROWSER` + `onboard` ready)*.
- [ ] 14. **Google linked**: private 5-Tab Sheet + Docs guide + reports folder linked *(else `LOCAL_OFFICE_FALLBACK_READY` + local `$KB.xlsx`, `USER_GUIDE.docx`, `reports/` ready)*.
