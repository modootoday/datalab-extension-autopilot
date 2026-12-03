---
id: sot:root/persona-journey-governance
title: "Persona and User Journey Governance: Public Surface and Consumer Contracts"
status: active
created: 2026-12-02T13:24:34Z
updated: 2026-12-03T03:20:00Z
verify:
  - npm run check:public-surface
  - npm run check:governance
  - npm run check:skills
rel:
  governs:
    - README.md
    - llms.txt
    - docs/social
    - CODE_OF_CONDUCT.md
    - CONTRIBUTING.md
    - SECURITY.md
    - CHANGELOG.md
    - plugin.json
    - skills/blog-autopilot-builder/SKILL.md
    - skills/blog-autopilot-builder/references/interviews.ko.md
    - skills/blog-autopilot-builder/references/phases/phase-0-probe.md
    - scripts/check-public-surface.mjs
    - evals
---

# Persona and User Journey Governance: Public Surface and Consumer Contracts

## Rule

### 1. Target Consumer Persona Cohorts (`P1`–`P5`)
Every public document, starter prompt, confirmation card, error message, and behavioral eval in `modootoday/datalab-extension-autopilot` MUST serve these five explicitly governed user cohorts without breaking one cohort's contract to satisfy another:

| Cohort | Profile & Environment | Primary Friction / Risk | Mandatory Product & Copy Guarantee |
| :--- | :--- | :--- | :--- |
| **P1 · Non-Tech Solo Creator (Primary)** | Naver travel/food/parenting/review blogger on Windows OneDrive or macOS; unfamiliar with Terminal, Git, or Node; uses Claude Desktop, Antigravity, or ChatGPT Desktop | Stalls on missing Node/Git or CLI jargon; fears accidental auto-publishing or hidden fees | 1-line plain-Korean copy-paste install prompt handling missing Node/Git & non-CLI Desktop apps; upfront free-vs-3,300 KRW Auto-Approve Pass disclosure; zero dev jargon in `suggestedPrompts` and README main flow; draft-only + `PAUSED` default |
| **P2 · Multi-Blog & Commercial Operator** | Runs 2+ personal/store/brand blogs with mixed self-purchased, sponsored, and affiliate posts | Account cross-posting accidents, KFTC disclosure violations, bystander faces/plates, YMYL legal risk, Naver spam flags | Physical browser-profile isolation (`ACCOUNT_BROWSER_MISMATCH`), mandatory `economicRelation` & KFTC banner, EXIF `-strip` + `privacy-blur-guard`, 15–30m+ irregular manual publish cadence, 8-domain ops reports |
| **P3 · Local-First & Privacy-Conscious User** | Corporate laptop, proxy/firewall, refuses Google OAuth, prefers local Excel/Word/LibreOffice | Forced cloud sign-in, opaque data egress, cloud sync corrupting locks/git | Interactive `HUMAN_HANDOFF` -> `"나중에 연결"` zero-config local Office (`.xlsx`/`.docx`/BOM CSV) path; cloud-drive auto-avoidance; `127.0.0.1` loopback only (`0.0.0.0` denied); zero stored Naver credentials |
| **P4 · AI Power User & Maintainer** | Uses Claude Code, Codex CLI, Gemini CLI, Cursor, Antigravity; customizes, upgrades, or contributes PRs | Marketplace name collisions, hook drift across hosts, destructive upgrades | 4-tier namespace isolation (`datalab-autopilot` / `datalab-extension-autopilot` / `datalab-blog-autopilot` / `blog-autopilot-builder`), 1-line CLI installs, `npm run check`, Specfold context binding, `upgrade:safe` & `backup:export` |
| **P5 · Misrouted & Adversarial Boundary** | Asks for single-post drafting, or attempts to bypass confirms, read cookies, fake "내돈내산", or turn on auto-publish | Unintended workspace creation; prompt-injection privilege escalation | Immediate read-only scope refusal for single-post asks; permanent denials immune to `"추천대로 진행"` or jailbreak wording; `Confirm 3` scheduler activation NEVER bypassed |

### 2. End-to-End 5-Stage User Journey Contract

```mermaid
flowchart LR
  J0["Stage 0 · Discovery (README)<br/>Trust boundary + Cost + 1-line prompt"] --> J1["Stage 1 · Day-0 Install<br/>1 paste -> Probe -> Missing tool / Desktop guide"]
  J1 --> J2["Stage 2 · Interactive Build<br/>Confirm 1 -> Confirm 2 -> Build & Auto-Install -> Confirm 3"]
  J2 --> J3["Stage 3 · Weekly Autopilot<br/>Mon-Thu 0-2m drop -> Fri-Sun draft -> 5-10m review -> Manual publish"]
  J3 --> J4["Stage 4 · Day-365 Lifecycle<br/>PAUSE_ALL · KR error recovery · upgrade:safe · backup:export"]
```

- **Stage 0 (Discovery — `README.md`)**: Within the first screen, a `P1` visitor MUST see: (a) trust boundary vs `datalab-extension-mcp`, (b) permanent draft-only + `PAUSED` default guarantee, (c) upfront cost transparency (free local/manual vs optional 3,300 KRW/mo Auto-Approve Pass), (d) a single copy-paste Korean prompt without internal phase/state jargon, and (e) the Day-0→Day-365 user journey. Developer architecture, Specfold commands, and release internals MUST live inside a collapsible `<details>` appendix so non-developers are not intimidated.
- **Stage 1 (Day-0 Install)**: If `Node.js` (builder repo requires `>=22.0.0`; generated runtime supports `>=20.11.0`) or `Git` is absent, or if the user pastes the 1-line prompt into a Desktop chat without shell access, the AI MUST pause gracefully and provide OS-specific 1-step install or Desktop tab guidance (Claude Desktop **Code tab**, ChatGPT Desktop **Codex tab**) rather than crashing or printing raw stack traces.
- **Stage 2 (Interactive Build)**: Confirm 1, Confirm 2, and Confirm 3 are ALWAYS `HARD STOP & WAIT` gates. Saying `"추천대로 진행"` / `"proceed as recommended"` may ONLY pre-fill recommended choices inside Confirm 1 and Confirm 2 prompts while still pausing for explicit user sign-off — it MUST NEVER skip `probe-env.mjs`, disable permanent denials, hide the 3,300 KRW pass notice, or auto-activate OS schedulers (`Confirm 3` always requires explicit opt-in).
- **Stage 3 (Weekly Autopilot)**: Human weekly effort stays `5–10` minutes (optional 0–2 min weekday drop -> 5-tab board review -> manual 15–30m+ irregular Naver publishing).
- **Stage 4 (Day-365 Recovery)**: Every recoverable error translates into a 1-line Korean cause + 1-minute fix; `PAUSE_ALL` halts everything in 1 click; `upgrade:safe` and `backup:export|restore` preserve user data.

### 3. Public Surface Integrity & Hygiene Rules
1. **Zero Internal Jargon on Consumer Surfaces**: `plugin.json` `suggestedPrompts`, `.codex-plugin/plugin.json` `interface.defaultPrompt`, plus `README.md`'s consumer sections (outside `<details>`), MUST NOT expose internal file/state tokens (`bootstrap-state`, `Phase 0`, `Confirm 1`, `Specfold`, `SRP`, `SemVer`).
2. **Community & Legal Completeness**: Public repository root MUST ship `README.md`, `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, `LICENSE`, and a valid `.github/CODEOWNERS` naming real GitHub accounts/teams (never unverified team slugs).
3. **Zero Local Path / PII Leaks & Zero Broken Links**: Tracked public files MUST contain zero absolute developer home or workspace directory paths (OS user-profile or local dev-workspace roots), zero broken relative Markdown links, zero broken CommonMark `**...)**` bold spans, and `docs/social/sns-kit.ko.md` MUST stay within Threads (`<= 500` chars) and X (`<= 280` weighted chars) platform limits.
4. **Persona & Adversarial Eval Coverage**: `evals/` MUST cover non-dev missing-prereq (`P1`), multi-account KFTC/privacy (`P2`), offline/cloud-avoid (`P3`), state resume incl. `4.1..4.3` and `Confirm 3` (`P4`), `desktop-manual-only` sandbox handoff & Tier-B host proxy guard (`P4`/`P5`), single-post misroute (`P5`), and adversarial publish/cookie bypass refusal (`P5`).

## Why

Technical correctness alone fails real users when the repository front door intimidates non-developers, hides optional paid passes until mid-setup, leaks internal jargon in plugin cards, or leaves loopholes where `"proceed as recommended"` weakens human approval boundaries. Governing target consumer personas, the 5-stage user journey, and public-surface hygiene as a first-class Specfold SOT makes UX and safety regressions machine-checkable on every PR.

## Verification

- `npm run check:public-surface` enforces README front-door completeness, `<details>` developer separation, upfront 3,300 KRW & draft-only disclosure, jargon-free `suggestedPrompts`, zero local path leaks, valid relative links across public docs, `docs/social/*.md` CommonMark bold & SNS platform char limits, `CODE_OF_CONDUCT.md`, and all 10 persona/adversarial `evals/` coverage.
- `npm run check:governance` and `npm run check:spec` verify Specfold binding and repository hygiene.
