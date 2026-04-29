---
description: Implementation report for TASK-FT002-001 Location Decision And Settings Domain.
status: final
---
# TASK-FT002-001 Implementation Report

## Summary
- Implemented map-presence domain policy for location freshness, accuracy, impossible speed, suspicious/stale/denied state and exact-action authorization.
- Implemented presence settings defaults and validation.
- Added application orchestration without persistence/runtime dependencies.
- Added deterministic unit/integration tests.

## Files
- `backend/src/slices/map-presence/domain/location-decision.ts`
- `backend/src/slices/map-presence/domain/presence-settings.ts`
- `backend/src/slices/map-presence/application/record-location-report.ts`
- `backend/src/slices/map-presence/application/update-presence-settings.ts`
- `backend/src/slices/map-presence/index.ts`
- `backend/src/index.ts`
- `tests/unit/map-presence-domain.test.mjs`
- `tests/integration/map-presence-application.test.mjs`

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Scope Notes
- No shared extraction.
- No viewport endpoint, UI, SSE, persistence repository, auth/session or map provider runtime.
