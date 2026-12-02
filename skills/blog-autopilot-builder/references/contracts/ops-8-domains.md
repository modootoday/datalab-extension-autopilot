# 8 Full-Ops Intelligence Modules (`$P/src/ops/`, `OPS_INTELLIGENCE_CADENCE`)

Run via `npm run ops:report -- --cadence=daily|weekly|monthly` and submit read-only Korean proposals to Board Tab 5 (`5_운영리포트_및_전략`) without executing any public side effects.

1. `report-generator.ts (D/W/M)`: daily anomalies/rank-drop; weekly traffic/dwell/revisit/KW/RPM/attribution/edit-diff; monthly growth/C-Rank/revenue/plan + Tab 4 sync.
2. `trend-radar.ts (W/M)`: **2–6 weeks ahead** seasonal/holiday/shopping/local risers + YoY + KiN surge + rival gaps -> scored `(demand x headroom x aiBriefingDelta x blogFit)` calendar.
3. `content-decay-auditor.ts (W)`: rank drop, dwell decay, stale facts (`fact-crosscheck` re-run) -> rewrite priority + diff proposal.
4. `cluster-hygiene.ts (Bi-W/M)`: orphan posts (0 internal links), keyword **Cannibalization**, series imbalance -> link/merge proposal.
5. `monetization-advisor.ts (W/M)`: AdPost RPM top/bottom, high-yield shopping/place/KW clusters, read-only ad/store report (**ad spend permanently denied**).
6. `community-digest.ts (D/W)`: read-only comment Qs/requests/sentiment -> feed `sparks` + **reply draft proposals ONLY** (human replies manually on Naver).
7. `competitor-radar.ts (Bi-W/M)`: benchmark blogs/influencers/cafes new topics, `benchmark_gap` counter-angles.
8. `ops-health-auditor.ts (W)`: 15–30m+ publish compliance, `aiMark`/KOGL1/KFTC gaps, DataLab Auto-Approve Pass minutes, disk `<10GB`, backups, locks.
