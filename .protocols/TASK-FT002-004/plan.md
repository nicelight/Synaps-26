---
description: Execution plan for TASK-FT002-004 Map Presence Realtime Readiness.
status: active
---
# TASK-FT002-004 Plan

## Plan
1. Add narrow platform outbox contract helper for event payload allowlist, forbidden-field scanning and topic authorization contract checks.
2. Add map-presence application helper that builds `map.marker_updated` outbox drafts only from already-decided safe marker DTOs.
3. Add contract tests for allowed serialization, forbidden raw `verified_location`/exact fields, authorized viewport topic, unauthorized denial and ownership/source contract.
4. Run `npm run lint`, `npm run typecheck`, `npm test`.
5. On PASS, update reports, backlog status/counts and changelog.

## EventPayloadSpec
- Event type: `map.marker_updated`.
- Owning slice: `map-presence`.
- Event group: `map.*`.
- Topic key: `map:viewport:{subscription_id}`.
- Recipient authorization: authenticated character with active viewport subscription; delivery-time visibility/block/privacy intersection is deferred to FT-016 transport, but this task records the contract and denies missing/mismatched subscription context.

## Fallback
- No fallback needed: richer task fields and approved EventPayloadSpec are present.
