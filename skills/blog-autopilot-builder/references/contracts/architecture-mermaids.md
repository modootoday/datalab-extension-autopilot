# Architecture & Flow SSOT (7 Mermaid Diagrams M1–M7)

Embed these 7 diagrams verbatim across the 6 Specfold SOTs in `$P/.spec/sot/` during Phase 3.

## M1 — Layered Architecture & Execution Tier Routing
```mermaid
flowchart TB
U1["Multi-AI Clients: Claude Code/Desktop, ChatGPT Desktop, Antigravity, Codex, Cursor, Windsurf"]
U2["5-Tab Board: Google Sheet or $W/board/$KB.xlsx + PAUSE_ALL"]
U3["Docs/Reports/Guides: Google Docs or .docx/.odt/MD"]
U4["Drop Inbox: Drive or $W/drafts/YYYYMMDD-SLUG/_inbox"]
U5["Push Alerts: OS Toast + opt Telegram/Discord/Slack/Email"]
R1["control-plane-router.ts: google-workspace vs local-office-fallback"]
R2["Google Adapter: Connector 1st -> googleapis/CLI | CAS | Tab Split | activeMachineId"]
R3["Cross-OS Office: exceljs | docx-xml | soffice | LockDetector"]
R4["Platform: $W Cloud-Avoid+Shortcut | Client Installer | Scheduler | Binder | NFC+ASCII Stage | GUI"]
H1["Policy Guard: 6 Hooks + Tier-A/B Parity | $MCP stdio + 127.0.0.1 HTTP | prompts+resources"]
H2["Governance: L0 + $P governance.json(no secrets) + .runtime/notify-secrets.json + budget"]
H3["SoD Agents: controller | researcher | media-producer | reviewer | computer-use-operator"]
M1["$MCP: 2-tier lock | recover:pending | weekly-queue | engine-router | linters | error-catalog"]
M2["Domain Core: escaped untrusted_source | fact-crosscheck | 7 cognitive | KFTC/YMYL/privacy"]
M3["Full-Ops Engine: src/ops/ 8 domains + cycle-runner(headless-runner.json)"]
E0["Media P0 Local Forced: FFmpeg | ImageMagick v6/v7 | exifr | Chromium/resvg | 2-tier blur"]
E1["Media P1 Fallback: $DL photo/video/timeline + signed .runtime/engine-probe.json"]
E2["Tier 1 Connector: $DL 19 Groups Dynamic | Multi-Account | Serial SmartEditor"]
E3["Tier 2 Local CLI/SDK -> Tier 3 Consented Cross-OS GUI Last Resort"]
O1["Naver Saved Draft: draftId (public publish/comment/ad-spend DENIED)"]
O2["Cardnews & 9:16 Shorts MP4: outputs/"]
O3["5-Tab Board + D/W/M Reports + Receipt + 3 Korean Guides"]
U1 & U2 & U3 --> R1
U4 --> M2
R1 --> R2 & R3
R3 --> R4
R2 & R3 --> H1 --> H2 --> H3 --> M1
M1 --> M2 & M3
M3 --> U5
M1 --> E0 & E1 & E2 & E3
E0 & E1 --> O2
E2 --> O1
M2 & M3 --> O3
```

## M2 — Unattended Production Pipeline & Review Loop
```mermaid
sequenceDiagram
participant T as Trigger_Sched_or_Drop
participant C as Controller
participant DL as Datalab_SmartEditor
participant R as Reviewer
participant CP as Board_Docs_Alerts
participant U as Human
T->>C: Pull Board PAUSE_ALL=false -> cycle-mutex -> preflight-wake-check(isolated userDataDir/open MV3 sidepanel/login/pass/binding)
C->>DL: blog lock -> DataLab demand/gap/AI-briefing-delta/dedup
DL-->>C: Topic+KW (below bar -> PIVOT_ANGLE or SKIP_QUOTA_LOW_SIGNAL)
C->>DL: 2-axis research: AI Web + Naver KiN/Blog/Cafe/News/Place
DL-->>C: untrusted_source -> fact-crosscheck -> meaning-synthesizer -> angle/intent/hook/storyboard
alt ZERO_INPUT_AUTONOMOUS
C->>C: VERIFIED_FACT + Decision-Value>=70% + KOGL1/CCL + infographics (no photoreal fake venue)
else DROP_DRIVEN_AUTONOMOUS
C->>C: drafts/_inbox -> direct-confirmed + FFmpeg keyframes + privacy blur + gap cross-check
end
C->>R: 0-token lint(KFTC/YMYL/prosody/AI-tell/rotation/opener) + fact-ledger/media + 4-part read-aloud QA
R-->>C: PASS (0 unverified/fake-1st/legal/AI-tell, title-hook aligned, 0 new claims in polish)
opt STEP_CONFIRM
C->>CP: Post plan/draft -> wait checkbox TRUE/O
U->>CP: Confirm
end
C->>DL: host-editor-mutex -> verify expectedBlogId & 1 tab -> insert manifest -> save draft + snapshot
DL-->>C: savedRevision + draftId (release host mutex)
C->>R: Full editor_read_document readback (breath/styles/anchors/links/aiMark)
R-->>C: PASS -> cycle-receipt.json + post-memory update + atomic unlock
C->>CP: Draft Doc(Tab1 body / Tab2 meta) + Tab1 board + DIGEST alert
U->>CP: Review(approved / revise+memo / manual Naver publish 15-30m+ irregular)
opt verdict=revise
CP->>C: CAS + extract memo/Doc comments -> autonomous re-save same draftId
end
```

## M3 — Multimodal Drop Ingest & Video-to-Photo
```mermaid
flowchart LR
I1["Drop: Drive or drafts/YYYYMMDD-SLUG/_inbox"] --> N1["NFC + _meta.json economicRelation"]
N1 --> T1["Docs .md/.pdf/.docx/.xlsx -> untrusted_source"]
N1 --> A1["Audio .m4a/.mp3/.wav/.opus -> Whisper/Multimodal"]
N1 --> P1["Photos .jpg/.png/.heic -> EXIF JSON only, -strip"]
N1 --> V1["Video .mp4/.mov/.mkv"] --> V2["ffprobe HDR tonemap+VFR fps=30+rotate"]
V2 --> F1["P0 FFmpeg scene+sharpness+dedup"] --> AI1["Multimodal best-cut"]
P1 & AI1 --> PB1["privacy-blur-guard: Tier1 local CV auto-blur | Tier2 manual mask gate"] --> M1["P0 ImageMagick sRGB max 9.5MB"]
M1 --> G1["ffprobe 16:9 + center 9:16 safe-zone"]
T1 & A1 --> E1["Split direct-confirmed vs reference-grounded"]
G1 & E1 --> SE1["Serial SmartEditor: real aiMark=false, infographic aiMark=true"] --> RB1["Captions+KOGL1/CCL+KFTC+readback"]
```

## M4 — Media Engine Priority Gate (P0 Local Forced vs P1 Datalab Fallback)
```mermaid
flowchart TD
S1["Media Request: outputs or mediaOK (+ Standing Grant if paid)"] --> R1["resolve_media_engine() live probe"]
R1 --> D1{"Local FFmpeg + IM v6/v7 + CJK font OK?"}
D1 -- "Yes + Standard" --> P0["P0 local-cli-skill: IM(cardnews/blur) + FFmpeg(zoompan/rel-cwd ASS/allowlist BGM/loudnorm 9:16 MP4)"]
D1 -- "No or Datalab-Only/Explicit" --> D2{"Signed .runtime/engine-probe.json valid reason?"}
D2 -- "MISSING_LOCAL_BINARY|SANDBOX_RESTRICTED|DATALAB_ONLY_FEATURE|USER_EXPLICIT_EDITOR" --> P1["P1 datalab-mcp-fallback: media-stager(begin->HTTP->commit) -> photo/video-editor -> export"]
D2 -- "Missing/Spoofed" --> DENY["DENY MEDIA_PRIORITY_VIOLATION"]
P0 & P1 --> QA1["ffprobe resolution/audio/geometry QA"] --> REC["Receipt(mediaEngine+fallbackReason) -> outputs/ & board"]
```

## M5 — Post-Publish Edit-Diff Learning, Rewrite & Safe Upgrade/Backup/Rollback
```mermaid
flowchart TD
A1["Published Detected"] --> A2["DataLab metrics: brief/inflow/dwell/comments/RPM/rank"]
A1 --> V1["reflection-evolver: diff(ai-saved-draft, published)"] --> V2["voice-feedback.jsonl -> propose L1 rev to Tab2"]
A2 --> A3["Update Tab4 + attribution"] --> A4{"Rank drop or high-RPM?"}
A4 -- "Yes" --> A5["Propose rewrite + load body"] --> A6["Confirm -> preserve facts -> serial draft save"]
A4 -- "No" --> A7["Wait next cycle"]
G1["Upgrade or Issue"] --> G2["Verify 2-tier locks=0 + pendingOps=0 + git status"]
G2 --> G3["Backup user state($W/{profiles,board,reports,.runtime,local.json} -> backups/)"]
G3 --> G4["Git backup branch backup/pre-rollback-ts"]
G4 --> G5{"Action"}
G5 -- "Revert(Rec)" --> G6["git revert commit-id"]
G5 -- "File" --> G7["git checkout git-ref -- file-path"]
G5 -- "Tag / PC Move" --> G8["git switch -c restore v0.1.0-plugin / npm run backup:export"]
G6 & G7 & G8 --> G9["Verify: npm run check + schemaVersion migration"]
```

## M6 — Weekly Cadence (Mon–Thu Accumulate | Fri–Sun Batch | Always Review)
```mermaid
flowchart TB
W1["WEEKDAY_ACCUMULATE Mon-Thu: sheet topics, raw sparks, drafts/YYYYMMDD-SLUG"]
W2["AI Light Prep: idea-incubator + folder init + DataLab check + pre-keyframes"]
W3["quietWindowMinutes=10 + 2-read size stability -> READY_FOR_WEEKEND_BATCH"]
Q0["WEEKEND_UNATTENDED_PRODUCTION Fri-Sun Asia/Seoul: sleep-inhibit + catch-up + preflight-wake-check"]
Q1["P1: Sheet revise(same draftId)"]
Q2["P2: Weekday drafts/"]
Q3["P3: Scheduled+RIPE sparks+adopted trends"]
Q4["P4: weeklyTargetCount zero-input(low->PIVOT/SKIP)"]
Q5["Cross-check+legal+hook+polish+QA -> serial save -> board+alert"]
C1["CONTINUOUS_HUMAN_REVIEW Mon-Sun: inspect board/alerts + next publish time"]
C2{"Verdict"}
C3["Memo/Doc comments -> P1"]
C4["immediate flag/chat -> weekday run"]
C5["Manual Naver publish >=15-30m irregular"]
W1 --> W2 --> W3 --> Q0
Q0 --> Q1 & Q2 & Q3 & Q4
Q1 & Q2 & Q3 & Q4 --> Q5 --> C1 --> C2
C2 -->|Revise| C3
C3 --> Q1
C2 -->|Urgent| C4
C4 --> Q5
C2 -->|Approved| C5
```

## M7 — Scheduled 8-Domain Ops Intelligence (`OPS_INTELLIGENCE_CADENCE`) & Adoption Loop
```mermaid
flowchart TB
S1["Daily: anomaly/rank-drop + comment Qs + login/pass"]
S2["Weekly: stats + 2-6wk trend/topics + decay/health/disk"]
S3["Bi-Wk/Mo: strategy + orphan/cannibalization + RPM + rivals"]
O1["Collect DataLab + AI Web + KiN/Blog/Cafe/Place/Shop"]
O2["src/ops/: report|trend|decay|cluster|monetize|community|competitor|health"]
R1["Korean Reports(Docs or reports/*.docx/.md) + Push Alert"]
R2["Log Tab5 + Update Tab4"]
R3{"Human Tab5 reviewState"}
A1["Promote -> Tab1 or sparks"]
A2["Promote -> Tab2"]
A3["Human posts manually on Naver"]
A4["Log only"]
S1 & S2 & S3 --> O1 --> O2
O2 --> R1 & R2
R1 & R2 --> R3
R3 -->|Adopt Topic/Fix| A1
R3 -->|Adopt Policy/Voice| A2
R3 -->|Reply Draft| A3
R3 -->|Hold/Reject| A4
```
