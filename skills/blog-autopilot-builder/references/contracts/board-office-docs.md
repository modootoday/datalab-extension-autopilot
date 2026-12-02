# 5-Tab Board, Cross-OS Office, Korean Error Catalog & 3 User Docs (`ControlPlaneAdapter`)

## 1. 5 Korean Tabs (`$KB` — Localize ALL Tab Names, Column Headers, Dropdown Values & `PAUSE_ALL` Row to Natural Korean)
- **Tab 1 (`1_콘텐츠_파이프라인`)**: AI cols (`jobId,blog,track,dueDate,topic/kw,economicRelation,stage,outputs,planLink,draftLink,sourceDir,draftId,qaResult,lastPublishAt,recommendedNextPublishAt,publishSafetyState,updatedAt,approvalSnapshot,statusMemo`) | **Human cols (never overwrite)**: `verdict[pending|approved|revise|hold|published],scheduleSlot[weekend_default|immediate|next_week],planOK,draftOK,mediaOK,humanMemo`.
- **Tab 2 (`2_승인_게이트`)**: Top **`PAUSE_ALL_AUTOMATION [TRUE|FALSE]`** (`<-> .runtime/PAUSE_ALL.json`) + `Standing Grant`, L0 overlay, schedule, overwrite, L1 `voiceConstitution` rev.
- **Tab 3 (`3_블로그_프로필`)**: persona, `browserApp`, `profileLabel`, `ymylClass`, `voiceConstitution`, `tabooLexicon`, preset, schedule, active rev (opt `0_sparks`).
- **Tab 4 (`4_성과_대시보드`)**: DataLab metrics + attribution (`hookType,angleType,editCutRatio`) + monthly LLM/API/pass usage.
- **Tab 5 (`5_운영리포트_및_전략`)**: AI cols (`proposalId,blog,domain,cadence,summary,priorityScore,reportLink,recommendedAction,createdAt`) | **Human cols**: `reviewState[unread|adopt|hold|reject],priority,humanDirective`.

## 2. Korean Error Translator (`human-error-catalog.ts`)
Map >=15 codes (`HOST_MULTI_EDITOR_BLOCKED`, `WAITING_OFFICE_FILE_CLOSE`, `APPLE_BUNDLE_NEWER_NEEDS_EXPORT`, `WAITING_USER_RESOLVE_SUGGESTIONS`, `LOCK_ORPHANED_MANUAL_RECOVERY`, `HALLUCINATION_GUARD_BLOCKED`, `CONFLICT_USER_MODIFIED`, `MEDIA_PRIORITY_VIOLATION`, `DATALAB_MCP_FIRST_VIOLATION`, `SKIP_QUOTA_LOW_SIGNAL`, `STATUTORY_CLAIM_BLOCKED`, `PRIVACY_MASK_REQUIRED`, `ACCOUNT_BROWSER_MISMATCH`, `MCP_SCHEMA_DRIFT_RUN_UPGRADE`, `PAUSED_BY_USER`) -> `[KR 1-line cause] + [1-min fix] + [doc anchor]`.

## 3. Modes, Google API & Cross-OS Local Office Fallback (`control-plane-router.ts`)
- **Modes & Google API**: Default `AUTONOMOUS_REVIEW_ONLY`, optional `STEP_CONFIRM` (paid always Tab 2). Sheets `BOOLEAN` validation + narrow header-mapped writes + row-hash CAS (`CONFLICT_USER_MODIFIED`) + `activeMachineId`. Docs: rename default tab -> `Tab1 [Body]`, add `Tab2 [Meta]` (no empty Tab0), read Drive comments & `suggestionsViewMode=SUGGESTIONS_INLINE` (`WAITING_USER_RESOLVE_SUGGESTIONS`).
- **Windows Local Office**: `$W/board/$KB.xlsx` (`exceljs`, strict OOXML dropdowns `O,X` & Korean verdicts), `*.docx` (`docx` write + `jszip`/`fast-xml-parser` reading `w:ins`/`w:del`/`w15:done`), `office-lock-detector.ts` (`~$*`/`EBUSY` -> `.runtime/pending-board-patch.json` `WAITING_OFFICE_FILE_CLOSE` + temp->`fsync`->`.bak`->swap).
- **macOS Local Office**: Same strict OOXML; newer `.numbers`/`.pages` -> `osascript` or `APPLE_BUNDLE_NEWER_NEEDS_EXPORT` + NFC.
- **Linux Local Office**: Same OOXML + optional `soffice` `.ods`/`.odt` via isolated `-env:UserInstallation=file://<tmpDir>` + `.~lock.*#`.
- **Mirror & Migration**: UTF-8 BOM `\uFEFF` `.csv` + `.mirror.md`; `npm run board:migrate-to-google` (`board/.migration-ledger.json`, `--dry-run`, `--on-conflict`, mark local `MIGRATED_READONLY`, `syncEpoch++`).

## 4. Phase 6 Korean Docs (`npm run help:generate`)
1. `$P/docs/INSTALL_GUIDE.md` (3-OS Day-0, proxy/TCC/firewall, per-client auto-install, PC move)
2. `$P/docs/TROUBLESHOOTING.md` (15+ error table, Day-1 30s card, 15 KR recipes)
3. `$KH` (Google Docs or `$W/docs/USER_GUIDE.docx` + template `USER_GUIDE.md`, 9 sections incl. weekly/monthly rhythm, 15–30m+ publish safety, 3,300 KRW pass, KFTC/YMYL, media P0/P1, push setup, rollback/backup, `onboard`).
