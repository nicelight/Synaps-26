---
description: Second red verification report for TASK-FT004-002 after semantic fix.
status: final
---
# TASK-FT004-002 Red Verification R2 Report

Semantic verdict: semantic-pass.

## Scope Checked
- Prior artifacts: `TASK-FT004-002-S-RED-VERIFY-final-report-code-01.md`, `TASK-FT004-002-S-RED-FIX-final-report-code-01.md`, `.protocols/TASK-FT004-002/verification.md`.
- Specs/contracts: REQ-006, REQ-012, REQ-024, FT-002, FT-004, EP-001, `doc/ARCHITECTURE.md`, `doc/EndpointMap.md`, `security-and-platform.md`, `api-contract.md`, `data-model-contract.md`, ADR-003.
- Code/tests: `backend/src/slices/geo-zones-and-spots/application/user-spot-query.ts`, `presentation/user-spots.ts`, `infrastructure/user-spots-read-repository.ts`, `tests/integration/geo-user-spot-query.test.mjs`, map-presence exact-action helpers/tests.

## Findings
- No semantic-fail findings found in R2.

## Reported Red-Fail Fixes
- Radius/boundary nearby logic is substantively fixed. `isViewerNearbySpot()` now uses `distance(viewer.verifiedLocation.point, spot.center) <= nearbyRadiusMeters + spot.radiusMeters`, which matches circular spot/glade intersection semantics for MVP spot geometry and covers inside-circle plus near-boundary cases.
- Clean/fresh exact-action evidence is correctly kept at the map-presence boundary. `geo-zones-and-spots` requires `locationState === "clean"`, a `verifiedLocation`, and `canAuthorizeExactActions === true`; map-presence `canAuthorizeExactAction()` owns freshness/accuracy policy checks, avoiding duplicated threshold ownership in the geo slice.
- Regression tests cover inside large-radius spot, near boundary, far outside boundary, display-only denial, stale evidence denial and suspicious evidence denial.

## Leakage / Ownership Checks
- Normal user spot visibility still filters through active `social` and `trash` only; disabled and non-MVP spot kinds are hidden.
- Nearby/far details do not expose raw `verified_location`, exact user coordinates, report inputs or map-presence evidence details.
- No admin geo commands/UI or `/admin/geo/*` behavior was added; admin ownership remains with `admin-geo-and-roles`.
- No broad shared business abstraction was introduced; the geo slice imports only map-presence geo/exact-action primitives and owns only spot query policy.

## Residual Assumptions
- `canAuthorizeExactActions` must be produced by map-presence exact-action authorization wiring, not hand-built from untrusted request payloads.
- Repository spot records are valid FT-004 circular spot read models; geometry validation remains covered by FT-004 domain/contract tests.
- `GET /geo/spots?bbox` currently uses center-in-bbox filtering for returned summaries; this was not part of the semantic-fail fix and does not affect the corrected nearby details decision.

## Evidence
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- Relevant passing tests include `nearby spot details account for circular spot radius`, `spot nearby options require clean exact-action location evidence`, and `exact action authorization requires clean fresh verified location`.

## How This Could Still Be Wrong
- If future runtime wiring constructs `AuthorizedSpotViewerContext` directly from client-supplied fields instead of map-presence server decisions, nearby options could be over-authorized. That is a future integration risk, not a current semantic failure in this task's implemented scope.

## Counterproposal / Escalation Path
- No blocking counterproposal. During auth/session integration, add a contract test that constructs `AuthorizedSpotViewerContext` only from server-side map-presence exact-action decisions.

SEMANTIC_VERDICT: pass
