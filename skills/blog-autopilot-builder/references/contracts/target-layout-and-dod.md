# Unified Workspace Layout & 14 Definition-of-Done Gates

## 1. Unified Workspace Blueprint (`$W` & `$P`)

```text
$W/                                   # Single unified root (Documents/$KR | cloud-avoid D:\$KR or ~/$KR)
|-- plugins/datalab-blog-autopilot/   # [$P -- Git repo & installable plugin bundle; ZERO personal data/secrets]
|   |-- plugin.json                   # name="datalab-blog-autopilot", allowed top-level fields only
|   |-- .claude-plugin/{plugin.json, marketplace.json}, .codex-plugin/plugin.json, gemini-extension.json
|   |-- mcp_config.json($MCP), hooks.json, governance.json(non-secret policy only; refs .runtime/notify-secrets.json)
|   |-- README.md, GEMINI.md, spec.toml, package.json, tsconfig.json, .editorconfig, .gitattributes, .gitignore
|   |-- assets/                       # logo.svg(128+, transparent, 10% pad); opt fonts/(pinned OFL) & audio/(BGM)
|   |-- templates/                    # board/template.xlsx, USER_GUIDE.md, profile.schema.json, legal-lexicon.ko.json
|   |-- docs/                         # INSTALL_GUIDE.md, TROUBLESHOOTING.md, ROLLBACK_GUIDE.md
|   |-- hooks/policy-hook-entry.mjs   # Zero-dep CWD-independent shim -> dist/hooks/policy-hooks.js
|   |-- rules/(AGENTS.md + 9 .md + opt custom-*.md), skills/(11 dirs), agents/(5 .md), .spec/(6 SOTs w/ 7 Mermaids)
|   |-- src/                          # platform/, domain/, ops/, ingest/, adapters/, media/, runtime/, migrations/, hooks/, mcp/, cli/
|   |-- dist/                         # Compiled JS output (npm run build FIRST)
|   \-- tests/                        # Node test runner (compiled dist/tests/*.test.js)
|-- drafts/<YYYYMMDD>-<SLUG>/         # _meta.json(economicRelation), _inbox/, research/, docs/, outputs/
|-- board/                            # $KB.xlsx, .mirror/*.csv, .migration-ledger.json
|-- profiles/<blogId>/                # browser-binding.json, rev-*, runtime/controller.lock.json, memory/post-memory.jsonl, sparks/spark-ledger.json, voice-feedback.jsonl, runs/
|-- reports/, docs/(USER_GUIDE.{md,docx}), backups/
|-- .runtime/                         # bootstrap-state.json, headless-runner.json, notify-secrets.json(0600), PAUSE_ALL.json, locks, probes
\-- .datalab-workspace.local.json     # + home pointer ~/.datalab-autopilot-workspace.json
```

- **Dependencies**: `devDeps(typescript, @types/node, @modootoday/specfold, eslint/oxlint)`; `deps(@modelcontextprotocol/sdk, ajv, ajv-formats, exceljs, docx, jszip, fast-xml-parser, pdfjs-dist, exifr; googleapis if Google API)`.
- **Asset Realism Policy**: Prefer verified OS CJK fonts (`Malgun Gothic`/`Noto Sans KR`/`AppleSDGothicNeo`) so Phase 4 NEVER stalls on missing font downloads; `$P/assets/fonts/` and `$P/assets/audio/` are optional unless user provides pinned files or verified SHA-256 OFL sources (Shorts without BGM cleanly use silent `anullsrc`).
- **Required `.gitignore` inside `$P`**: `drafts/*`, `profiles/*`, `reports/*`, `board/*.xlsx`, `board/*.csv`, `board/*.ods`, `board/*.odt`, `board/.mirror/`, `board/.migration-ledger.json`, `docs/USER_GUIDE.docx`, `~$*`, `.~lock.*`, `*.icloud`, `*.numbers`, `*.pages`, `.DS_Store`, `Thumbs.db`, `.runtime/`, `.mcp.local.json`, `.datalab-workspace.local.json`, `backups/`, `.env*`, `*.pem`, `*.key`, `*credentials*.json`, `*token*.json`, `*notify-secrets*.json`, `node_modules/`, `dist/`.

## 2. Definition of Done (14 Predicate Gates)

### Core Pass (`CORE_PLUGIN_PASS` — 100% Mandatory)
- [ ] 1. Single `$W` hosts `$P` + all 7 sibling user dirs; `resolveWorkspaceRoot()` + home pointer verified; 0 personal files/secrets in `$P`.
- [ ] 2. `npm run doctor` reports all 10 environment probes + headless runner capability accurately.
- [ ] 3. Git (`precomposeunicode`/`quotepath`/`eol=lf`), `v0.1.0-plugin` tag, `.gitignore` + `secret:scan` (incl. `dist/` & webhook tokens) verified.
- [ ] 4. `npx spec check` 0 errors; 6 SOTs (7 Mermaids); `governance:audit` (`<=24000B`, `alwaysOn<=6000` CJK tok) PASS.
- [ ] 5. Hard safety boundaries + escaped `<untrusted_source>` + cross-check/7 cognitive/KFTC/YMYL(`legal-lexicon.ko.json`)/2-tier privacy + 8 ops domains PASS.
- [ ] 6. `npm run check` (all 15 test suites) 100% PASS; `$P/dist/` compiled JS verified.
- [ ] 7. 6 hooks (active `policy-hook-entry.mjs`) + Tier A/B host hook-parity + `$MCP` (`@modelcontextprotocol/sdk`, `stdio` + `127.0.0.1` HTTP + `prompts/list` + `resources/list`) verified.
- [ ] 8. Phase 5.5: `plugin:install-clients` + `plugin:verify-clients` live handshake + `uninstall-clients` restore + 1-line Korean test prompt verified.
- [ ] 9. P0 local media (incl. portrait pillarbox & Chromium/resvg Korean infographics) + ASCII staging + P1 `$DL` HMAC-signed probe fallback verified.
- [ ] 10. `$DL` 19 capability groups dynamic registry + `media-stager.ts` + `recover:pending` + bounded `awaiting_confirm` poll + `doctor --live` drift probe verified.
- [ ] 11. `weekly-queue`, Tab 5 `adopt` promotion, pre-flight `PAUSE_ALL` pull, Google CAS/Docs fallback/`activeMachineId`, Cross-OS Office lock-replay + `board:migrate-to-google` dry-run verified.
- [ ] 12. Headless runner profile + OS scheduler (default `PAUSED`, InteractiveToken/launchd-PATH/linger) + browser auto-recovery + notifier (`.runtime/notify-secrets.json`) + telemetry + `human-error-catalog` (20+) + `upgrade:safe`/`maintenance:prune`/`backup:export|restore` + 3 Korean docs verified.

### Live External Gates (`LIVE_CONNECTED_GATES`)
- [ ] 13. **Browser + DataLab linked**: `rev-0001` & `browser-binding.json` onboarded *(else `BOOTSTRAP_PARTIAL_PENDING_BROWSER` + `onboard` ready)*.
- [ ] 14. **Google linked**: private 5-Tab Sheet + Docs guide + reports folder linked *(else `LOCAL_OFFICE_FALLBACK_READY` + local `$KB.xlsx`, `USER_GUIDE.docx`, `reports/` ready)*.
