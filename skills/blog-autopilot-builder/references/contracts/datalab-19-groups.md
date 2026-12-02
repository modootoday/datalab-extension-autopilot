# `$DL` 19 Dynamic Capability Groups (`toolset-registry.ts`)

Discover live via `tools/list` + `datalab_find_tools` -> `datalab_list_tools` -> `datalab_call` (no static tool hardcoding). Every call checks `browser-profile-binder.ts` (`expectedBlogId`), Auto-Approve Pass minutes, and poll-only waits on `awaiting_confirm`:

1. `connection`, `browser-tabs`: browser/session/tab pin (`expectedBlogId` + `tabId`, single SmartEditor tab).
2. `blog-brief`, `blog-insights`: daily brief (1st), summary, realtime/series, calendar, top/soaring, inflow, audience, device, dwell, followers, revisit, revenue/RPM, impressions, existing post read.
3. `keyword-research`: search/autocomplete/QRA, trend/YoY, volume, opportunity, integrated research, KiN demand, web read, local/job trends, outline, SEO/AEO/GEO, calendar.
4. `serp-watch`, `benchmark`, `comment-stats`: Naver total/blog/cafe/news/KiN/web/video/image(license)/influencer/ad, my rank, `coverageGaps`, `benchmark_gap`, read-only comments.
5. `place`, `shopping`, `ad-bidding`, `store-settlement`: Place (info/reviews/AI briefing/nearby/coupons/booking/wait/promos/owner read-only), Shopping (categories/rank/risers/seasonality/demo), Ad/Store (read-only if user credentials present).
6. `editor-control`, `editor-detail`: capabilities, open/collapse, full readback, title/draft/manifest (`operationId`), image (`<=9.5MB`, `-strip`, blurred), **draft save ONLY (refresh `expectedRevision` after every mutating op)**, draft list/open/undo, SEO/links, components/`aiMark`/styles(50-rule chunks)/paragraph styles(never override `quotation` alignment)/tables/native place map(no map screenshots)/link cards/caption+link.
7. `photo-editor`, `video-editor`, `video-timeline`, `gallery`, `media-staging`: P1 fallback ONLY (requires signed `.runtime/engine-probe.json`); `media-stager.ts` (`<=9.5MB[10MB]` img, `<=480MB[500MB]` vid/aud, `<=10m`, `<=2MB` LUT, monotonic `fence`, begin/HTTP/commit/status/cancel; paid narration requires `Standing Grant`).
8. `pumasi`: read/open vs submit/cancel (**auto-submit permanently denied**).
