# TASK-FT004-001 Red Verify Report

SEMANTIC_VERDICT: semantic-fail

## Scope Reviewed
- Specs: `FT-004`, requirements, architecture, slice boundaries, data/security/api/mutation contracts, state baseline, `EndpointMap` geo/admin sections.
- Implementation: `backend/src/slices/geo-zones-and-spots/domain/geo-zone-validation.ts`, `backend/src/db/migrations/0004_geo_zones_and_spots.ts`, related exports and tests.

## Findings

1. PostGIS-invalid polygons can pass domain validation.
   - Evidence: `assertPolygonCoordinates` only checks array shape, at least 4 positions, coordinate ranges and closed ring (`geo-zone-validation.ts:149-165`). It does not check self-intersection, minimum distinct points, ring validity, polygon area, nested ring validity or MultiPolygon validity.
   - Why this is semantic failure: FT-004 requires invalid geometry rejection and admin geo commands must reuse this validation contract. The DB later has `ST_IsValid(geometry)` (`0004_geo_zones_and_spots.ts:29`), so the domain contract can accept geometry that PostGIS rejects. Admin/application code reusing the contract would get false confidence, then fail at persistence/error mapping instead of rejecting through the FT-004 validation boundary.
   - Risk class: geometry validation not PostGIS-compatible; tests prove only open-ring rejection, not PostGIS-invalid closed polygons.

2. DB subtype ownership invariants are not enforced between `geo_zones` and subtype tables.
   - Evidence: `districts.geo_zone_id` and `spots.geo_zone_id` are plain unique FKs to `geo_zones(id)` (`0004_geo_zones_and_spots.ts:35,42`). There is no composite FK/check/trigger ensuring a `districts` row points to `geo_zones.zone_kind = 'district'` and a `spots` row points to `geo_zones.zone_kind = 'spot'`.
   - Why this is semantic failure: architecture/data contracts assign City/GeoZone/District/Spot invariants to `geo-zones-and-spots`, and FT-004 depends on district/spot type/state correctness. The domain validator checks payload `zoneKind`, but persisted data can drift if any future admin migration/repository writes inconsistent rows.
   - Risk class: incorrect district/spot type invariants; migration ownership is slice-local but constraints are incomplete for the model it introduces.

## Checked Risk Areas
- Admin ownership: no admin orchestration/UI was added; ownership did not drift into `geo-zones-and-spots` presentation/application.
- Short-code rule: not invented; FT-004 explicitly specifies `3` English letters plus optional digit.
- Active/disabled semantics: domain rejects active `disabledAt` and disabled without `disabledAt`; normal-user visibility helper hides disabled and non-social/trash spots. This is directionally correct for current scope.
- Normal-user visibility: no user endpoint was implemented in this task, so visibility exposure is not currently wrong, but future query code must not rely on DB rows without joining/checking `geo_zones.state` and `spot_kind`.
- Shared abstractions: no over-broad shared business abstraction was introduced; validation stayed in the owning slice.

## Hidden Assumptions
- Domain validation is assumed to be the reusable validation contract for admin geo commands, but it currently cannot guarantee the same geometry validity as PostGIS.
- DB schema assumes application code will maintain subtype consistency, despite the migration introducing durable tables where this invariant should be protected.

## Counterproposal / Escalation Path
- Make district geometry validation PostGIS-compatible by either delegating final geometry validity to a repository/application validation step that maps `ST_IsValid` failures to `GEO_GEOMETRY_INVALID`, or by explicitly narrowing the domain contract to structural pre-validation and documenting DB/PostGIS as the authoritative validity gate.
- Add persistence-level subtype integrity, for example composite uniqueness on `(id, zone_kind)` in `geo_zones` plus composite FKs from `districts(geo_zone_id, expected_kind)` / `spots(...)`, or triggers/checks that reject mismatched subtype links.
- Add tests with a closed self-intersecting polygon and a subtype mismatch attempt; current tests are too narrow to catch these semantic breaks.

## How This Could Still Be Wrong
- If the intended contract was only structural pre-validation and all PostGIS validity/error mapping is intentionally deferred to a later infrastructure task, finding 1 becomes a documented spec gap rather than implementation failure. Current task wording and verification evidence present it as completed geometry validation, so the safer verdict is `semantic-fail`.
