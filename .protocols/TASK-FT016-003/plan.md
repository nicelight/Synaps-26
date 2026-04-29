---
description: Execution plan for TASK-FT016-003.
status: active
---
# TASK-FT016-003 Plan

## Scope
- Add a minimal outbox-to-realtime bridge that reads pending outbox records, resolves the approved `EventPayloadContract`, validates through `RealtimePublisher` and marks records published or failed.
- Keep durable DB schema unchanged; use the existing platform-owned outbox abstraction and in-memory test store for current working state.
- Add integration contract tests for approved publish, missing contract fail-closed behavior and forbidden payload rejection.

## Non-Scope
- No Redis, queues, brokers or background workers.
- No new business visibility rules in realtime.
- No frontend token/session changes.
- No DB migration.

## Verification Targets
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run db:verify` only if DB changes occur.
