---
description: Code implementation report for TASK-FT012-002.
status: final
---
# TASK-FT012-002 Code Report

## Summary
- Added moderation-owned block graph visibility decision for active block edges, removed block records and shared-conversation exceptions.
- Updated map viewport character filtering so block hooks hide candidates unless `sharesConversationWithViewer` is true.
- Added unit/integration regression coverage for block graph behavior and blocked map visibility with the shared-chat exception.

## Changed Code
- `backend/src/slices/moderation-and-safety/domain/moderation.ts`
- `backend/src/slices/map-presence/application/viewport-character-query.ts`
- `tests/unit/moderation-domain.test.mjs`
- `tests/integration/map-presence-application.test.mjs`

## Security Notes
- No broad chat search or staff browsing was added.
- Existing report-context grant scope remains bounded by `TASK-FT012-001` behavior.
- Block/unblock outbox payload allowlists were not expanded.

## Verification
- PASS: `npm run build`
- PASS: `node --test tests/unit/moderation-domain.test.mjs tests/integration/moderation-application.test.mjs tests/integration/map-presence-application.test.mjs`
- PASS: `npm run lint`
- PASS: `npm run typecheck`
- PASS: `npm test`
- DB verify not run: no DB changes.

## Notes
- No commit was created.
