---
description: Code implementation report for TASK-FT002-004 red-verification semantic fix.
status: final
---
# TASK-FT002-004 Code Report 02

## Summary
- Resolved the red-verification semantic failure by making platform outbox payload validation apply the global forbidden field names and field-name patterns recursively across nested objects and arrays.
- Preserved the existing per-event `EventPayloadSpec` allowlist and per-event forbidden fields for `map.marker_updated`.
- Added regression coverage for nested `status_preview.initData` and nested token-like fields before outbox draft serialization.
- Added positive coverage that legitimate nested safe map marker DTO fields still serialize.

## Changed Code
- `backend/src/platform/outbox/event-payload-contract.ts`
- `tests/integration/contracts/events/map-presence-marker-updated-contract.test.mjs`

## Changed Specs
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/mutation-contract.md`

## Scope Notes
- Scope stayed within TASK-FT002-004 outbox/event payload contract readiness.
- No SSE transport, outbox worker, frontend realtime or broader map-presence behavior was added.
