---
description: FT-004 GeoZone, districts, spots and map-visible MVP spot types.
status: draft
epic: EP-001
source_of_truth:
  - doc/PRD.md
  - doc/GLOSSARY.md
  - doc/EndpointMap.md
---
# FT-004 Geo Zones And Spots

## Use Cases
- User sees active social and trash spots on map.
- User opens spot details with distance-dependent options.
- Geo-domain validation defines valid city, district and spot geometry/state rules for admin operations owned by `admin-geo-and-roles`.

## Acceptance Criteria
- Districts and spots use `GeoZone`; glade does not.
- District geometry is polygon/multipolygon; MVP spot geometry is circle by center/radius.
- Normal user map shows only active `social` and `trash` spots.
- Far spot shows only full name and description; in-glade spot shows all MVP options.
- Trash spot click can show `мусор выбрасывать сюда`.

## Edge Cases & Failure Modes
- Invalid geometry is rejected. Domain validation performs structural pre-validation for supported GeoJSON shape, coordinate ranges, closed polygon rings, minimum distinct ring points, non-zero ring area and obvious self-intersections; PostgreSQL/PostGIS `ST_IsValid` remains the final geometry validity authority at persistence and must map validity failures to `GEO_GEOMETRY_INVALID` at application/API boundaries.
- Spot short code must be `3` English letters plus optional digit.
- Disabled zones do not participate in normal user flows.
- Boundary migrations from dependent slices may add referential constraints to geo-owned tables only when they declare `geo-zones-and-spots` ownership metadata and do not mutate geo business state; `district-chat` may use this for persistent district chat identity.

## Verification Targets
- Endpoint map: `/geo/cities`, `/geo/districts`, `/geo/spots` and geo-domain validation contracts used by `/admin/geo/*`.
- Events: geo-domain events are emitted by admin commands owned by `admin-geo-and-roles` after FT-004 validation passes.

## Test Strategy Pointers
- Unit tests for geometry and short code validation.
- Integration tests for distance-dependent spot details.
- Contract tests proving admin geo mutations cannot bypass FT-004 geometry/state validation.
