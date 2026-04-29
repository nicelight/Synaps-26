---
description: Implementation plan for FT-004 Geo zones and spots.
status: draft
---
# IMPL-FT-004 Geo Zones And Spots

## Source Artifacts
- `.memory-bank/features/FT-004-geo-zones-and-spots.md`
- `.memory-bank/architecture/slice-boundaries.md`
- `.memory-bank/contracts/data-model-contract.md`

## Goals
- Implement City/GeoZone/District/Spot domain invariants and user-visible spot queries.
- Provide validation contracts for admin geo commands owned by FT-013.

## Steps
- Add PostGIS-backed geo schema and validation domain.
- Implement social/trash active spot visibility and distance-dependent spot details.
- Expose validation contracts for admin orchestration.

## Expected Touched Files
- `backend/src/slices/geo-zones-and-spots/**`
- `backend/src/db/migrations/**`
- `tests/**`

## Tests
- Geometry validation, short code validation, spot visibility integration, admin validation contract tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- Normal user sees only active `social` and `trash` spots.
- Far spot reveals only name/description; nearby spot reveals MVP options.
