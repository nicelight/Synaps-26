---
description: Red verification fix report for TASK-FT002-003 MapLibre Map UI marker ownership boundary.
status: final
---
# TASK-FT002-003 Red Verification Fix Report

## Scope
- Owning slice: `map-presence`.
- Contour: Telegram Mini App / User.
- Touched layers: frontend presentation and e2e smoke tests.

## Fix
- Removed frontend `slice(0, 30)` marker truncation from `createMapScreenState()`.
- Kept backend authoritative for viewport cap and ordering; frontend now renders provided safe marker view models as-is.
- Added non-blocking `map-characters-contract-overflow:<count>` diagnostic state and `data-testid="map-contract-diagnostic"` UI when more than `30` markers arrive.
- Updated e2e coverage to assert all `35` provided markers are retained, order is not frontend-truncated, and overflow diagnostic is visible.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Verdict
- Red verification semantic-fail is resolved for the frontend marker cap/order ownership issue.
