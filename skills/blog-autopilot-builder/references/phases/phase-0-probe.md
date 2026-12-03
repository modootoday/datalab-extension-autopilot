# Phase 0 — Turn-1 Read-Only Auto-Probe & Confirm 1 (`HARD STOP`)

Load alongside: [env-and-safety.md](../contracts/env-and-safety.md), [interviews.ko.md](../interviews.ko.md).

## Execution Steps

1. **Zero Disk Writes & Missing-Prereq Fallback**: Do NOT create `$W`, `$P`, Git repos, or install packages on Turn 1. If the current AI host has no shell access (e.g., Claude Desktop or ChatGPT Desktop general Chat tab) or if `node` (install Node 22 LTS `>=22.0.0` for builder; generated runtime supports `>=20.11.0`) / `git` is missing, stop cleanly and give 1-step plain-Korean setup guidance (Claude Desktop **Code tab**, ChatGPT Desktop **Codex tab**, `winget install OpenJS.NodeJS.LTS Git.Git`, `brew install node git`, or `apt install nodejs npm git`) before resuming.
2. **Resume Check First (incl. Custom `$W` Pointer)**: Run `node "<SKILL_DIR>/scripts/probe-env.mjs"`. Check `savedWorkspacePointer.workspaceRoot` first (if present), else `workspace.workspaceRoot`, and run `node "<SKILL_DIR>/scripts/state-machine.mjs" status --workspace "<W>"`. If state exists, resume from `nextPhase` (including Phase 4 sub-phases `4.1..4.3`) instead of repeating answered interviews.
3. **10-Point Diagnosis + Headless & Sandbox Check**: Inspect `probe-env.mjs` JSON (`node`, `git`, `media`, `extendedMedia`, `workspace`, `aiClients`, `headless.recommendedRunner`, `headless.desktopOnlyWarning`, `sandboxRestricted`) plus live availability of `$DL` (`datalab-extension-mcp`), Chromium extension (`https://app.datalab.tools`), Naver login/sidepanel, optional `https://skills.modoo.today`, and Google Workspace connector/CLI.
   - If `headless.desktopOnlyWarning === true`, inform the user plainly that Desktop-only apps run in **Interactive Login Catch-Up** mode (or can add a CLI runner later for full unattended schedules).
   - If `sandboxRestricted === true`, inform the user that writes outside the current folder or `npm install` may require expanding workspace permissions or running 1 printed command in their terminal at Phase 1/5.
4. **Korean Summary + Confirm 1**: Summarize observable findings in natural Korean (<= 5 rows) and ask **Confirm 1** (6 questions covering client scope, `$W` path, track, board backend, 2-tier privacy mode, and Tier-B host policy when applicable from [interviews.ko.md](../interviews.ko.md#1-confirm-1-phase-0-진단-직후--hard-stop--wait)).
5. **HARD STOP & WAIT (Unconditional)**: End your turn and wait for explicit user approval. Even if the user wrote `"추천대로 진행"` / `"proceed as recommended"`, only highlight the `(추천)` options in the Confirm 1 summary and still pause before writing any files, installing tools, or mutating host configs.
6. **Post-Confirm Setup & `HUMAN_HANDOFF` Branch**:
   - Install approved missing T1/T2 tools (**Node 22 LTS `>=22.0.0`**, `Git`, `FFmpeg`, `ImageMagick` avoiding Win `System32\convert.exe`, `npx -y @modootoday/datalab-extension-mcp install`, optional local Python CV detector if user wants automated face/plate blur). Only invoke T3 GUI on explicit consent.
   - If Datalab extension, Naver login/sidepanel, or Google OAuth is missing, present [HUMAN_HANDOFF](../interviews.ko.md#2-human_handoff-일시중단재개-안내) and **HARD STOP**:
     - User replies `"완료"` -> re-probe and verify live session.
     - User replies `"나중에 연결"` -> set `liveMode = "LOCAL_OFFICE_FALLBACK_READY"` or `"BOOTSTRAP_PARTIAL_PENDING_BROWSER"` and proceed directly to Phase 1.
