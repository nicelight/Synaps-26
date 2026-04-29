---
description: Code implementation report for TASK-FT002-004.
status: final
---
# TASK-FT002-004 Code Report

## Summary
- Added platform outbox event contract helpers for allowlist validation, forbidden-field scanning and topic-key validation.
- Added `map-presence` `map.marker_updated` outbox draft builder from safe marker DTOs only.
- Added topic authorization contract helper for active viewport subscription checks.

## Changed Code
- `backend/src/platform/outbox/event-payload-contract.ts`
- `backend/src/platform/outbox/index.ts`
- `backend/src/slices/map-presence/application/map-marker-updated-event.ts`
- `backend/src/slices/map-presence/index.ts`
- `backend/src/index.ts`

## Tests
- `tests/integration/contracts/events/map-presence-marker-updated-contract.test.mjs`

## Scope Notes
- No SSE transport, frontend realtime, viewport subscription runtime or broad outbox worker was implemented.
- Outbox draft is produced only after `map-presence` has already produced a safe marker DTO.
