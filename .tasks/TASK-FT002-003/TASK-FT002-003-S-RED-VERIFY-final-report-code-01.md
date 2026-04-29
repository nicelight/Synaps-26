---
description: Adversarial semantic verification report for TASK-FT002-003 MapLibre Map UI.
status: final
---
# TASK-FT002-003 Red Verification Report

## Scope
- Owning slice: `map-presence`.
- Contour: User / Telegram Mini App.
- Reviewed layers: frontend presentation in `frontend/src/features/map/**`, thin frontend map provider adapter in `frontend/src/platform/map/**`, and `tests/e2e/map/map-ui.test.mjs`.
- Normative sources: FT-002, EP-001, ADR-005, security/platform contract, `doc/ARCHITECTURE.md`, `doc/EndpointMap.md`, and task protocol artifacts.

## Finding
- SEMANTIC-FAIL: `frontend/src/features/map/map-screen.ts:56` applies `input.characters.slice(0, 30)` inside the frontend before marker projection, and `tests/e2e/map/map-ui.test.mjs:49` asserts that frontend capping behavior. FT-002 and `doc/EndpointMap.md` define the `30` marker limit and overflow ordering as backend-authoritative viewport/query behavior: glade characters, then online, then nearest to viewport center, then recent active. This implementation can mask a backend contract violation or wrong upstream ordering by silently truncating whatever array it receives, and the test reinforces the wrong ownership boundary instead of detecting order/limit drift. It is not an immediate privacy leak, but it is disciplined-but-wrong for `map-presence` ownership because the frontend has no data to validate the required ordering.

## Negative Checks
- No raw `verified_location` is rendered by `renderMapScreenHtml`; extra JS input fields are ignored by `toSafeMarkerViewModel`.
- UI renders beam markers (`synaps-beam--*`) and no avatar markup was found in the map UI path.
- MapLibre remains optionally injected; `package.json` does not add a runtime MapLibre dependency assumption.
- Provider style config rejects non-project-owned style URLs and does not hard-code external provider secrets.
- Fallback renders `data-testid="map-unavailable"` with public-safe guidance and no provider diagnostic detail.
- CSS uses `100svh` and safe-area env values; no obvious desktop-only layout assumption was found for the smoke scope.
- No auth, SSE/EventSource, localStorage/sessionStorage token handling, or unrelated auth/SSE scope creep was found in the changed frontend map files.

## Gates Run
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm run test:e2e`: PASS.

## Recommendation
- Move the authoritative `30` cap and PRD ordering assertion to backend/integration contract tests for `/map/characters` or the map read model.
- In frontend, render the already-authorized marker list and optionally fail/flag diagnostics if more than `30` markers arrive, rather than silently owning the cap/order policy.

## SEMANTIC_VERDICT
- semantic-fail
