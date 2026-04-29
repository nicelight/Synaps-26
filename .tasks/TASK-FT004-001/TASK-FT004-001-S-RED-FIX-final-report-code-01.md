# TASK-FT004-001 Red Verification Fix Report

## Scope
- Fixed only `TASK-FT004-001` geo-zone domain validation, migration integrity, tests and Memory Bank baseline/changelog/spec notes.
- No admin orchestration, user geo endpoints, UI or cross-slice behavior was added.

## Fixes
- Added structural district ring pre-validation for minimum distinct positions, non-zero area and obvious self-intersection; PostgreSQL/PostGIS `ST_IsValid` remains documented as the final geometry validity authority at persistence.
- Enforced subtype integrity in `0004_geo_zones_and_spots` with composite `(geo_zone_id, zone_kind)` foreign keys so district subtype rows cannot point at spot GeoZones and spot subtype rows cannot point at district GeoZones.
- Added unit coverage for a closed self-intersecting polygon and migration/DB smoke coverage for subtype mismatch rejection.

## Gates
- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm test`: PASS
- `npm run db:verify`: PASS

## Verdict
- Red verification semantic-fail findings are resolved for this task scope.
