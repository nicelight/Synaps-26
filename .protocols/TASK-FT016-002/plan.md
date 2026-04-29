---
description: Execution plan for TASK-FT016-002.
status: active
---
# TASK-FT016-002 Plan

## Scope
- Add platform viewport subscription state and request handler for `/api/v1/realtime/map-viewport`.
- Compose map viewport topic authorization with the existing SSE delivery-time authorization hook.
- Add minimal frontend realtime helpers for viewport request DTOs and resync/reconnect state.
- Add tests for topic authorization, viewport constraints and unauthorized replay denial.

## Non-Scope
- No durable DB/outbox polling integration.
- No domain visibility rule implementation inside realtime.
- No Redis, WebSocket, queue or external broker.

## Verification Targets
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run db:verify` only if DB/migrations change.
