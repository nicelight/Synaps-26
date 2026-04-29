---
description: Implementation plan for FT-016 Realtime SSE.
status: draft
---
# IMPL-FT-016 Realtime SSE

## Source Artifacts
- `.memory-bank/features/FT-016-realtime-sse.md`
- `.memory-bank/contracts/security-and-platform.md`
- `doc/ARCHITECTURE.md`

## Goals
- Implement SSE stream, cursor reconnect/resync, viewport topic filtering and `RealtimePublisher` boundary.

## Steps
- Implement platform SSE connection and cursor lifecycle.
- Implement topic authorization and viewport subscription.
- Integrate with PostgreSQL outbox and approved event payload specs.

## Expected Touched Files
- `backend/src/platform/realtime-sse/**`
- `backend/src/platform/outbox/**`
- `backend/src/db/migrations/**`
- `frontend/src/platform/realtime/**`
- `tests/**`

## Tests
- SSE auth, topic filtering, cursor reconnect/resync and payload allowlist contract tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- Client reconnects with last event id and receives resync-required response for expired cursor.
