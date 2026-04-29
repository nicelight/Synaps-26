---
description: Repeat adversarial semantic verification report for TASK-FT002-003 after red-fix.
status: final
---
# TASK-FT002-003 Red Verification R2 Report

## Scope
- Owning slice: `map-presence`.
- Contour: User / Telegram Mini App.
- Reviewed layers: frontend presentation in `frontend/src/features/map/**`, thin frontend map provider adapter in `frontend/src/platform/map/**`, and `tests/e2e/map/map-ui.test.mjs`.
- Normative sources: FT-002, EP-001, ADR-005, security/platform contract, `doc/ARCHITECTURE.md`, implementation plan and task protocol artifacts.

## Prior Finding Recheck
- Previous semantic-fail was caused by frontend-owned marker truncation via `slice(0, 30)` before projection, which could hide backend viewport cap/order drift.
- Current `createMapScreenState()` projects `input.characters.flatMap(toSafeMarkerViewModel)` without truncating or reordering markers.
- When more than `30` safe markers arrive, the frontend emits `map-characters-contract-overflow:<count>` in state and renders a non-blocking `data-testid="map-contract-diagnostic"` warning.
- The overflow diagnostic does not hide data: tests assert `35` markers retained, marker `30` remains in order, and `marker-34` is rendered in HTML.

## Negative Checks
- No frontend cap/order enforcement remains in `frontend/src/features/map/**`; grep found no `slice(0, 30)` in the changed frontend map code.
- No raw `verified_location` is copied into `MapCharacterMarkerInput`, `SafeMapMarkerViewModel`, rendered HTML or state; the e2e fixture includes `verified_location` as adversarial extra input and asserts non-exposure.
- UI renders beam marker classes and status previews, not avatar markup.
- Provider config keeps project-owned style URL enforcement; external style URLs degrade to `map-unavailable` without exposing provider diagnostic details in user HTML.
- Provider `publicKey` remains client-side public map config only; no backend secret, Telegram auth payload, token storage, `localStorage` or `sessionStorage` usage was found in changed frontend map files.
- Mobile fallback remains safe for the smoke scope: viewport metadata is preserved, `100svh` and safe-area CSS are used, and MapLibre/WebGL failure degrades rendering rather than weakening backend geo rules.

## Gates Run
- `npm run typecheck`: PASS.
- `npm run test:e2e`: PASS.

## Residual Risks
- This frontend task still depends on backend/integration coverage to prove the authoritative `30` marker cap and FT-002 ordering policy for `/map/characters`; the frontend now intentionally detects rather than masks contract overflow.
- E2E remains deterministic render-model coverage, not real Telegram WebView/WebGL device coverage.

## SEMANTIC_VERDICT
- semantic-pass
