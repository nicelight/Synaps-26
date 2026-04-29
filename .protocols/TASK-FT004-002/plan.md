---
description: Execution plan for TASK-FT004-002 User Spot Queries.
status: active
---
# TASK-FT004-002 Plan

## Plan
1. Add application query contracts for user-visible spots and distance-dependent details.
2. Add presentation handlers with explicit authorized viewer context and API error envelopes.
3. Add minimal in-memory repository adapter for tests and contract-style usage.
4. Add integration tests for visibility, redaction and viewer/location requirements.
5. Update Memory Bank task status/changelog and run required gates.

## Acceptance Basis
- REQ-012.
- FT-004 AC lines: normal user map shows only active `social`/`trash`; far spot shows only full name/description; in-glade spot shows all MVP options.
- EndpointMap `/geo/spots?bbox` and `/geo/spots/{spot_id}`.

## Non-Goals
- Admin geo commands/UI.
- Spot map UI.
- Event emission.
- Persisted repository/PostGIS adapter beyond the existing migration schema.
