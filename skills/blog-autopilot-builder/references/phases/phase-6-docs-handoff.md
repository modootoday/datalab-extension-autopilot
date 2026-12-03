# Phase 6 — 3 Korean Docs, Git Tag, DoD Audit & Confirm 3 (`HARD STOP`)

Load alongside: [board-office-docs.md](../contracts/board-office-docs.md), [target-layout-and-dod.md](../contracts/target-layout-and-dod.md), [interviews.ko.md](../interviews.ko.md).

## Execution Steps

1. **Generate 3 Korean User Docs (`npm run help:generate`)**:
   - `$P/docs/INSTALL_GUIDE.md` (3-OS Day-0, proxy/TCC/firewall, per-client auto-install, PC migration)
   - `$P/docs/TROUBLESHOOTING.md` (20+ Korean error table, Day-1 30s card, 15 recipes, `recover:pending` guide)
   - `$KH` (Google Docs or `$W/docs/USER_GUIDE.docx` + template `USER_GUIDE.md`, 9 sections incl. weekly/monthly rhythm, 15–30m+ publish safety, 3,300 KRW pass, KFTC/YMYL, P0/P1 media, push setup, rollback/backup, `onboard`)
2. **Deterministic Final Audit & Initial Tag**:
   - Run `node "<SKILL_DIR>/scripts/audit-dod.mjs" --workspace "<W>"` and `npm run secret:scan` (both MUST exit `0`).
   - Verify all 14 DoD gates in [target-layout-and-dod.md](../contracts/target-layout-and-dod.md).
   - Commit tracked `$P` files (0 personal files), tag `v0.1.0-plugin`, and persist `liveMode` ONLY (do NOT mark `--phase 6` until Confirm 3 is signed off) via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --live-mode <status>`.
3. **Final Report & Confirm 3 (`HARD STOP & WAIT`)**:
   - Present final status (`FULL_LIVE_READY` | `LOCAL_OFFICE_FALLBACK_READY` | `BOOTSTRAP_PARTIAL_PENDING_BROWSER`), DoD summary, verified AI apps + restart/toggle notes + 1-line Korean test command, and `$W`/board/docs paths.
   - Ask **Confirm 3** from [interviews.ko.md](../interviews.ko.md#4-confirm-3-phase-6-구축설치-완료-직후--hard-stop--wait) and **HARD STOP & WAIT**:
     1. Run 1 live Zero-Input draft-save trial now (auto-defer if browser unlinked).
     2. Activate Fri–Sun batch + D/W/M ops OS schedulers (`PAUSED` -> `ACTIVE`).
   - Only AFTER explicit Confirm 3 user sign-off, persist Confirm 3 + Phase 6 completion via `node "<SKILL_DIR>/scripts/state-machine.mjs" save --workspace "<W>" --phase 6 --key confirm3 --json '<confirm3Json>'`.
