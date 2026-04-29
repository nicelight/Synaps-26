---
description: Handoff notes for TASK-FT002-001 Location Decision And Settings Domain.
status: active
---
# TASK-FT002-001 Handoff

## Status
- Done; verification PASS. Red-verification semantic-fail fixes implemented and gates passed.

## Changed Scope
- Added `backend/src/slices/map-presence/domain/location-decision.ts`.
- Added `backend/src/slices/map-presence/domain/presence-settings.ts`.
- Added `backend/src/slices/map-presence/application/record-location-report.ts`.
- Added `backend/src/slices/map-presence/application/update-presence-settings.ts`.
- Added `backend/src/slices/map-presence/index.ts` and exported it from backend root.
- Added map-presence unit/integration tests.

## Notes
- No viewport endpoint, UI, SSE, persistence repository, auth/session or map provider runtime was implemented.
- No shared extraction was introduced.
- Location threshold checks require an explicit `LocationDecisionPolicy`; concrete product policy wiring remains a later spec/implementation concern.
- Suspicious decisions may update `displayLocation`, but stale reports preserve the previous display location when available and do not publish stale report coordinates by default.
