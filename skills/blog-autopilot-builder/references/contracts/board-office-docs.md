# 5-Tab Board, Cross-OS Office, Korean Error Catalog & 3 User Docs (`ControlPlaneAdapter`)

## 1. 5 Core Korean Tabs (`$KB` — Localize ALL Tab Names, Headers, Dropdowns & `PAUSE_ALL` to Natural Korean)
- **Tab 1 (`1_콘텐츠_파이프라인`)**: AI cols (`jobId,blog,track,dueDate,topic/kw,economicRelation,stage,outputs,planLink,draftLink,sourceDir,draftId,qaResult,lastPublishAt,recommendedNextPublishAt,publishSafetyState,updatedAt,approvalSnapshot,statusMemo`) | **Human cols (never overwrite)**: `verdict[pending|approved|revise|hold|published],scheduleSlot[weekend_default|immediate|next_week],planOK,draftOK,mediaOK,humanMemo`.
- **Tab 2 (`2_승인_게이트`)**: Top **`PAUSE_ALL_AUTOMATION [TRUE|FALSE]`** (`<-> .runtime/PAUSE_ALL.json`) + `Standing Grant`, L0 overlay, schedule, overwrite, L1 `voiceConstitution` rev.
- **Tab 3 (`3_블로그_프로필`)**: persona, `browserApp`, `userDataDir`, `profileDirectory`, `profileLabel`, `ymylClass`, `voiceConstitution`, `tabooLexicon`, preset, schedule, active rev.
- **Tab 4 (`4_성과_대시보드`)**: DataLab metrics + attribution (`hookType,angleType,editCutRatio`) + monthly LLM/API/quota/pass usage.
- **Tab 5 (`5_운영리포트_및_전략`)**: AI cols (`proposalId,blog,domain,cadence,summary,priorityScore,reportLink,recommendedAction,createdAt`) | **Human cols**: `reviewState[unread|adopt|hold|reject],priority,humanDirective`.
- **Optional 6th Tab (`0_스파크_메모` / `0_sparks`)**: Separate optional capture sheet for raw weekday ideas synced to `profiles/<blogId>/sparks/spark-ledger.json` (never mixed into Tab 3 columns).

## 2. Korean Error Translator (`human-error-catalog.ts`)
Map >=25 codes (`HOST_MULTI_EDITOR_BLOCKED`, `WAITING_OFFICE_FILE_CLOSE`, `APPLE_BUNDLE_NEWER_NEEDS_EXPORT`, `WAITING_USER_RESOLVE_SUGGESTIONS`, `LOCK_ORPHANED_MANUAL_RECOVERY`, `HALLUCINATION_GUARD_BLOCKED`, `CONFLICT_USER_MODIFIED`, `MEDIA_PRIORITY_VIOLATION`, `DATALAB_MCP_FIRST_VIOLATION`, `SKIP_QUOTA_LOW_SIGNAL`, `STATUTORY_CLAIM_BLOCKED`, `PRIVACY_MASK_REQUIRED`, `ACCOUNT_BROWSER_MISMATCH`, `MCP_SCHEMA_DRIFT_RUN_UPGRADE`, `MCP_CLIENT_APPROVAL_REQUIRED`, `PAUSED_BY_USER`, `HEADLESS_RUNNER_UNAVAILABLE`, `BROWSER_RECOVERY_NEEDED`, `CONFIRM_POLL_TIMEOUT`, `PENDING_OPS_RECONCILE_REQUIRED`, `KOGL_LICENSE_UNVERIFIED`, `BOARD_UNREACHABLE_PAUSE_CHECK`, `HEIC_CONVERSION_UNAVAILABLE`, `AUDIO_TRANSCRIPTION_UNAVAILABLE`, `PASS_STATUS_UNSUPPORTED_WARN`) -> `[KR 1-line cause] + [1-min fix] + [doc anchor]`.

## 3. Modes, Mandatory `PAUSE_ALL` Pull, Google API & Cross-OS Local Office (`control-plane-router.ts`)
- **Mandatory Pre-Flight `PAUSE_ALL` Pull**: Before acquiring locks or calling an LLM, `preflight-wake-check.ts` MUST pull Tab 2 `PAUSE_ALL_AUTOMATION` from the active board (Google Sheet or `$KB.xlsx`) into `.runtime/PAUSE_ALL.json`. If the board is unreachable while `strictPauseSync=true`, fail closed (`BOARD_UNREACHABLE_PAUSE_CHECK`).
- **Modes & Google API**: Default `AUTONOMOUS_REVIEW_ONLY`, optional `STEP_CONFIRM` (paid always Tab 2). Sheets `BOOLEAN` validation + narrow header-mapped writes + row-hash CAS (`CONFLICT_USER_MODIFIED`) + `activeMachineId`.
  - **Docs Tab Capability Negotiation**: Prefer Docs v1 `Tab1 [Body]` + `Tab2 [Meta]` + `suggestionsViewMode=SUGGESTIONS_INLINE` (`WAITING_USER_RESOLVE_SUGGESTIONS`) via `googleapis` when available; if an active native Google Connector lacks Docs Tabs/Suggestions APIs, cleanly fall back to paired docs (`[Body]` + `[Meta]` links in Tab 1) without failing.
- **Local Office Lock & Replay (`office-lock-detector.ts`)**:
  - Windows/macOS (`~$*` / `EBUSY`) and Linux (`.~lock.*#`): defer AI-column patches to `.runtime/pending-board-patch.json` (`WAITING_OFFICE_FILE_CLOSE`) using temp -> `fsync` -> `.bak` -> atomic swap.
  - **Deterministic Patch Replay**: On every pre-read, pre-write, and startup, verify lock cleared -> read fresh workbook + row hashes -> replay ONLY AI columns (`human` columns untouched; on row-hash mismatch record `CONFLICT_USER_MODIFIED` in `statusMemo`) -> preserve OOXML dropdown validations (`O,X`, Korean verdicts) -> truncate queue atomically.
  - `.docx`: write via `docx`, read tracked changes/comments via `jszip` + `fast-xml-parser` (`w:ins`/`w:del`/`w15:done`).
  - macOS `.numbers`/`.pages`: check TCC before `osascript`; headless/denied -> `APPLE_BUNDLE_NEWER_NEEDS_EXPORT` + NFC.
  - Linux `.ods`/`.odt`: optional `soffice` via isolated `-env:UserInstallation=file://<tmpDir>`.
- **Mirror & Migration**: UTF-8 BOM `\uFEFF` `.csv` + `.mirror.md` (readable in any editor even without MS Excel); `npm run board:migrate-to-google` (`board/.migration-ledger.json`, `--dry-run`, `--on-conflict`, mark local `MIGRATED_READONLY`, `syncEpoch++`).

## 4. Phase 6 Korean Docs (`npm run help:generate`)
1. `$P/docs/INSTALL_GUIDE.md` (3-OS Day-0, proxy/TCC/firewall, Codex sandbox guidance, per-client auto-install, PC move)
2. `$P/docs/TROUBLESHOOTING.md` (20+ error table, Day-1 30s card, 15 KR recipes, `recover:pending` guide)
3. `$KH` (Google Docs or `$W/docs/USER_GUIDE.docx` + template `USER_GUIDE.md`, 9 sections incl. weekly/monthly rhythm, 15–30m+ publish safety, 3,300 KRW pass, KFTC/YMYL, media P0/P1 & privacy gate, push setup, rollback/backup, `onboard`).
