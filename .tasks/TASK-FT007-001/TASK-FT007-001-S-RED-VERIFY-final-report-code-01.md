---
description: Adversarial semantic verification report for TASK-FT007-001 District Chat Domain.
status: final
---
# TASK-FT007-001 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-fail.

## Top Substance Risks
- `backend/src/db/migrations/0005_district_chat.ts:8` changes the geo-owned `districts` table from a migration whose only declared owner is `district-chat`. This is a cross-slice schema mutation of `geo-zones-and-spots` owned persistence surface without declaring the boundary or co-owned migration responsibility.
- `backend/src/db/migrations/0005_district_chat.ts:9-17` does not enforce the active-district creation rule at the persistence boundary. The backfill and triggers filter `geo_zones.state = 'active'`, but a direct insert into `district_chats` for an existing disabled district is still accepted because the FK only validates `(district_id, geo_zone_id)` against `districts`.
- Tests prove SQL shape and one happy DB smoke path, but do not assert that `district_chats` rejects disabled district GeoZones at insert time.

## Hidden Assumptions
- The implementation assumes all DB writes to `district_chats` go through the domain helper or the provided triggers. That is not yet true because no real DB repository/application command exists, and the migration itself is the authoritative persistence layer for this task.
- The implementation assumes adding a composite unique constraint to `districts` is a local district-chat concern. Specs define `City`, `GeoZone`, `District` and `Spot` as owned by `geo-zones-and-spots`.

## Cross-Boundary Impact
- `district-chat` is allowed to read district containment/identity from `geo-zones-and-spots`, not mutate GeoZone/District owned state. Adding a constraint to `districts` may be acceptable as a boundary-enabling schema change, but it should be explicit in owner metadata/specs or moved to the owning geo migration/contract.

## Architectural Concerns
- The slice boundary is mostly preserved in runtime code: no write endpoint, no auth/session, no realtime and no geo data mutation were added.
- The migration is broader than its declared ownership because it alters a table owned by another slice.

## State/Data Consistency Concerns
- Non-district/spot targeting is materially blocked by the `districts` path and the FT-004 subtype FK.
- Disabled district targeting is only blocked by creation paths, not by `district_chats` table constraints. This leaves a persistence hole for future application code, manual repair scripts or bad seed data.
- The active district chat invariant is maintained by backfill and triggers for ordinary district/geo activation flows, but not protected against direct bad inserts or deletion of `district_chats` rows.

## Operational Concerns
- Migration `down` order is internally consistent for objects it creates.
- No write endpoint scope creep was found.
- No outbox/SSE/audit payload surface was added, so security event-payload constraints are not newly violated.

## Future Maintenance Cost
- Future `TASK-FT007-002` can accidentally trust `district_chats` rows as valid district chats even if a disabled-district row was inserted outside the narrow trigger path.
- Ownership ambiguity around geo table constraints can make later FT-004/admin-geo migrations harder to reason about.

## How This Could Still Be Wrong
- If the product intent is that disabled districts retain their district chat rows for history and later read/admin access, then existing rows after disable are acceptable. The failure here is narrower: creation of a new chat for an already disabled district is not blocked at DB insert time.

## Counterproposal / Escalation Path
- Add a persistence-level guard for `district_chats` insert/update that validates the referenced `geo_zones` row is `zone_kind = 'district'` and `state = 'active'` at creation time, while preserving existing chat history if a district is later disabled.
- Move the composite `districts(id, geo_zone_id)` uniqueness to the geo-owned migration/contract, or declare `0005_district_chat` as an explicit boundary migration involving `geo-zones-and-spots` and document why this schema mutation is allowed.
- Add DB verification coverage for attempted `district_chats` insert against a disabled district GeoZone.
