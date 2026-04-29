---
description: Execution plan for TASK-FT016-001.
status: final
---
# TASK-FT016-001 Plan

## Plan
1. Add minimal `backend/src/platform/realtime-sse` primitives for authenticated SSE request handling, cursor/Last-Event-ID replay, resync-required envelope and safe event serialization.
2. Keep topic authorization deny-by-default with an explicit delivery-time hook and a narrow self-topic default.
3. Reuse existing auth session and outbox payload contract helpers; do not add Redis, queues, brokers or domain visibility/business rules.
4. Add frontend platform URL/resync helpers without binding to UI state.
5. Add `tests/realtime` coverage for unauthenticated rejection, topic filtering/no leak, reconnect and expired cursor resync.
6. Update backlog, changelog, baseline/testing docs and task reports.
7. Run `npm run lint`, `npm run typecheck` and `npm test`; skip DB verify unless schema changes.

## Verification Targets
- Unauthenticated SSE request returns `SSE_AUTH_REQUIRED` without sensitive details.
- Authorized stream emits only self or hook-authorized topics.
- Cursor query and `Last-Event-ID` replay only events after the cursor.
- Unknown/expired cursor emits `realtime.resync_required` with `SSE_CURSOR_EXPIRED` payload.
- SSE envelope rejects non-allowlisted/forbidden payload fields before serialization.
