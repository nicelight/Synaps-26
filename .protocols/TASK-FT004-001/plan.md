# TASK-FT004-001 Plan

## Steps
1. Add local geo-domain validation types/functions for City/GeoZone/District/Spot invariants.
2. Add minimal PostGIS-aware migration for City/GeoZone/District/Spot ownership and DB constraints.
3. Add deterministic unit/integration/migration tests for geometry, short codes, type/state rules and active/disabled invariants.
4. Run required gates and record evidence.
5. Update Memory Bank backlog/status/changelog and handoff artifacts only after PASS.

## Fallback
- Rich task fields are present in backlog card and IMPL plan; no fallback beyond FT-004 + contracts needed.

## Acceptance Basis
- REQ-011, REQ-012, REQ-018.
- FT-004 AC and edge cases.
- `doc/ARCHITECTURE.md` geo/admin ownership decision.
