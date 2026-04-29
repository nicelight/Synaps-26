---
description: Red verification report for TASK-FT004-002 User Spot Queries.
status: final
---
# TASK-FT004-002 Red Verification Report

Semantic verdict: semantic-fail.

## Scope Checked
- Specs: `REQ-006`, `REQ-012`, `REQ-023`, `REQ-024`, FT-004, EP-001, architecture query flow, API/data/security contracts and `doc/EndpointMap.md` geo sections.
- Code/tests: `backend/src/slices/geo-zones-and-spots/application/user-spot-query.ts`, `presentation/user-spots.ts`, `infrastructure/user-spots-read-repository.ts`, exports and `tests/integration/geo-user-spot-query.test.mjs`.

## Findings
- High: nearby spot details use center distance only. `isViewerNearbySpot()` returns nearby when `distanceMeters(viewer.verifiedLocation.point, spot.center) <= 50` in `backend/src/slices/geo-zones-and-spots/application/user-spot-query.ts:118-128`. FT-004 says MVP spot geometry is a circle and nearby behavior is for a spot within the user's glade. For circular spots, eligibility should account for spot geometry, at minimum circle/glade intersection or user-inside-spot semantics, not only center distance. A user inside a large spot with center more than `50 m` away incorrectly receives far-only details. This is disciplined but semantically wrong because tests cover only tiny/center-near spots.
- Medium: nearby eligibility assumes any supplied `verifiedLocation` snapshot is current and precise enough. `assertLocationSnapshot()` only checks finite timestamp and non-negative accuracy in `user-spot-query.ts:199-205`; it does not enforce the EndpointMap district/spot freshness default (`30-60 sec`), acceptable accuracy, or `location_state = clean`. If an integration passes a stale/low-quality but non-null snapshot, nearby MVP options can be unlocked. This is a hidden security assumption that should be made explicit or enforced at the application boundary.

## Checks That Passed
- Non-MVP and disabled spot leakage: no direct leakage found. `isUserVisibleSpot()` delegates to `isNormalUserVisibleSpot()` and allows only active `social`/`trash`.
- `display_location` acceptance: no direct `displayLocation` input is used for nearby calculation; only `viewer.verifiedLocation` is read.
- Raw `verified_location` exposure: response DTOs do not return viewer raw verified location.
- Admin ownership drift: no admin `/admin/geo/*` implementation was added.
- Error envelope: presentation handlers return the common `{ error, trace_id }` shape for handled failures.

## Hidden Assumptions
- Repository records are already valid circular spot read models with trustworthy `center`/`radiusMeters`.
- Caller has already authenticated the viewer and transformed session/location state into a safe `AuthorizedSpotViewerContext`.
- `verifiedLocation` means fresh, accurate and clean; this is not represented in the query contract.

## Cross-Boundary Impact
- The implementation stays in `geo-zones-and-spots` and reuses `map-presence` geo primitives, so there is no shared extraction or admin contour drift.
- The missing freshness/accuracy boundary depends on future auth/session/map-presence wiring; without a stricter contract, downstream runtime wiring can accidentally pass stale state.

## How This Could Still Be Wrong
- If product intentionally defines "spot within glade" as "spot center within glade," the center-only check is acceptable, but that interpretation is not stated in FT-004, EndpointMap, glossary or architecture and conflicts with circle spot geometry being part of the contract.

## Counterproposal
- Update nearby eligibility to use circular geometry semantics, for example `distance(viewer, spot.center) <= nearbyRadiusMeters + spot.radiusMeters` or a stricter explicitly documented rule.
- Add tests for a large social/trash spot where the viewer is inside/intersects the spot but the center is more than `50 m` away.
- Either enforce spot-specific freshness/accuracy/clean-state in `AuthorizedSpotViewerContext` or rename/document the context so callers can only construct it after the map-presence exact-action policy check.
