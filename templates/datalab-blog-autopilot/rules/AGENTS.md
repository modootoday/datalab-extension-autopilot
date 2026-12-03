# DataLab Tools Blog Autopilot — Core Safety Boundary

1. **Draft-Only Forever**: Save to Naver SmartEditor saved drafts (`draftId`) only; automated publish, delete, comment/like/neighbor submit, SNS upload, and ad spend are permanently denied.
2. **Workspace Isolation**: Keep personal drafts, profiles, boards, reports, and `.runtime/notify-secrets.json` outside this Git-tracked `$P` folder.
3. **Fail-Closed Hooks**: Keep `hooks/policy-hook-entry.mjs` -> `dist/hooks/policy-hooks.js` active and honor `$W/.runtime/PAUSE_ALL.json`.
4. **User-Maintained Layers**: Extend rules, skills, agents, docs, and domain/board/media/ops modules in Phases 4–6.
