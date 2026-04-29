---
description: Red verification fix report for TASK-FT007-001 District Chat Domain.
status: final
---
# TASK-FT007-001 Red-Fix Report

## Scope
- Owning slice: `district-chat`.
- Boundary coupling: `geo-zones-and-spots` for the geo-owned `districts` constraint used by the district chat FK.
- Excluded: write endpoint, UI, auth/session, realtime and geo business-state mutation.

## Fixes
- Added a `district_chats` DB trigger guard that rejects direct insert/update unless the referenced district maps to an active `geo_zones.zone_kind = 'district'` row.
- Kept existing district chat history compatible with later district disable by enforcing the active check only on chat creation/retargeting.
- Updated migration ownership metadata to declare both `district-chat` and `geo-zones-and-spots` because `0005_district_chat` adds a boundary-enabling constraint to the geo-owned `districts` table.
- Added integration and DB smoke expectations for disabled district rejection and migration ownership.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- `npm run db:verify`: PASS against configured PostgreSQL/PostGIS database.

## Semantic Status
- The reported semantic-fail conditions are resolved.
