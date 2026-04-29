---
description: Adversarial semantic verification report for TASK-FT004-003 Spot Map UI.
status: active
---
# TASK-FT004-003 Red Verification Report

## SEMANTIC_VERDICT
pass

## Scope Checked
- Owning slice: `geo-zones-and-spots`.
- Owning contour: User / Telegram Mini App.
- Touched layers reviewed: frontend presentation/map integration and e2e/static tests.
- Shared extraction: not used and not justified for this task.

## Adversarial Findings
- No semantic-fail findings.

## Checks
- Non-MVP spot exposure: `frontend/src/features/geo-zones-and-spots/spot-map.ts:48` filters frontend spot summaries to `social` and `trash`; `tests/e2e/geo-spots/spot-map-ui.test.mjs:38` covers hidden non-MVP type.
- Disabled spot exposure: frontend summary DTO has no `state`, so active/disabled authority stays with backend query contract; `backend/src/slices/geo-zones-and-spots/application/user-spot-query.ts:86` filters through backend visibility and `tests/integration/geo-user-spot-query.test.mjs:68` covers disabled/non-MVP exclusion.
- Far details: `frontend/src/features/geo-zones-and-spots/spot-map.ts:85` strips `mvp_options` unless `detail_level === "nearby"`; `tests/e2e/geo-spots/spot-map-ui.test.mjs:57` covers far redaction.
- Nearby options: frontend displays only injected `mvp_options` for backend/injected `nearby` detail; no frontend distance calculation or location eligibility logic was found.
- Location privacy: spot UI ignores raw `display_location`/`verified_location` fields and tests assert neither field name appears in state/HTML; map character `display_location` remains FT-002-authorized rendering input, while `verified_location` is not projected.
- Backend marker authority: `frontend/src/features/map/map-screen.ts:70` renders supplied backend markers and only flags overflow diagnostics; it does not re-rank, slice to 30, or invent eligibility decisions.
- Direct geolocation: searched changed frontend spot/map code; no `navigator.geolocation`, `watchPosition` or `getCurrentPosition` usage found.
- Admin UI scope creep: changed Mini App spot/map code contains no admin/role/moderator controls or RBAC bypass.
- Mobile/WebView: CSS uses `100svh`, `env(safe-area-inset-*)`, lightweight CSS-only rendering, no UI kit/runtime CSS-in-JS/heavy motion dependency.

## Evidence
- `npm run build && node --test tests/integration/geo-user-spot-query.test.mjs tests/e2e/map/map-ui.test.mjs tests/e2e/geo-spots/spot-map-ui.test.mjs`: PASS, 14/14 tests passed.

## Residual Risk
- The frontend cannot independently prove `active` spot state because the user spot summary DTO intentionally does not expose `state`. This is acceptable under the reviewed contracts because normal-user active/disabled filtering is backend-authoritative, but integration coverage must remain the guard for that invariant.
