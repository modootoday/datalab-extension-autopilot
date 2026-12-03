---
id: sot:root/human-governance
title: "Human Governance: HITL Authority, Safety Gates and Ownership"
status: active
created: 2026-12-02T10:59:08Z
updated: 2026-12-03T02:48:00Z
verify:
  - npm run check:governance
rel:
  governs:
    - README.md
    - CONTRIBUTING.md
    - SECURITY.md
    - LICENSE
    - .github/CODEOWNERS
    - .github/PULL_REQUEST_TEMPLATE.md
    - .github/ISSUE_TEMPLATE
    - .github/dependabot.yml
    - skills/blog-autopilot-builder/references/interviews.ko.md
---

# Human Governance: HITL Authority, Safety Gates and Ownership

## Rule

### 1. Repository Ownership & Review Authority
- Every pull request to `main` MUST pass automated CI (`ci.yml`) and follow `.github/PULL_REQUEST_TEMPLATE.md` with explicit sign-off across all 5 governance checklists (Architecture, Agent, Human, Persona & Public Surface, and Convention).
- Changes to trust boundaries, manifest schemas, security policies, or release workflows require a `CODEOWNERS` maintainer review and an active Specfold ADR (`adr:root/*`).
- Release tags (`vX.Y.Z`) are cut exclusively by a human maintainer after reviewing `CHANGELOG.md` and running `npm run check` per [[runbook:root/release-and-governance]].

### 2. End-User Human-in-the-Loop (HITL) Sovereignty
This builder and every runtime plugin it generates enforce non-negotiable human authority:
- **3 Mandatory Interactive Checkpoints**: Users explicitly approve (1) target AI clients, workspace path, mode, and board backend (`Confirm 1`), (2) profile/YMYL class, weekly schedule with 3,300 KRW Auto-Approve Pass disclosure, push alerts, and budget (`Confirm 2`), and (3) first live draft trial + OS scheduler activation (`Confirm 3`).
- **Permanent Ban on Autonomous Public Actions**: AI agents may ONLY save Naver blog drafts (`draftId`) and prepare local proposals. Blog publishing, scheduled publishing, post deletion, automated comments/likes/neighbor actions, SNS uploads, paid ad spend, and Google Drive deletion/public sharing are permanently denied.
- **Default `PAUSED` Automation**: Generated OS schedulers (`schtasks`, `launchd`, `systemd`) MUST initialize in `PAUSED` state until the user explicitly activates them at `Confirm 3`, and MUST honor 1-click `PAUSE_ALL` emergency stops at all times.
- **No Unconsented Credential or Host-Config Mutation**: Never read, log, or commit Naver cookies (`NID_AUT`/`NID_SES`), OAuth tokens, or API keys. Never silently overwrite AI client configs (`~/.claude.json`, `~/.gemini/config/mcp_config.json`, `~/.codex/config.toml`) without `.bak` backup, atomic merge, and explicit user consent; NEVER hand-edit Antigravity's `config.json`.

### 3. Korean-First Clarity & Security Disclosure
- All end-user prompts, interviews (`references/interviews.ko.md`), error translations (`20+` human error codes incl. `recover:pending`), and generated guides MUST use natural, jargon-minimized Korean so non-developers can operate and recover safely.
- Security vulnerabilities MUST be reported privately via `SECURITY.md` channels rather than public issues.

## Why

Unattended automation earns user trust only when irreversible actions remain strictly human-owned, defaults fail safe (`PAUSED`, draft-only, `.bak` backups), and every confirmation gate is legible to non-technical creators.

## Verification

- `npm run check:governance` confirms required human governance files (`README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.github/CODEOWNERS`, `.github/PULL_REQUEST_TEMPLATE.md`) exist and contain zero leaked secrets.
- `evals/turn1-probe-hard-stop/` verifies agents stop at `Confirm 1` with Korean choices before touching disk.
