---
description: Adversarial frontend/auth/session verification report for TASK-FT001-003.
status: final
---
# TASK-FT001-003 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass
- No disciplined-but-wrong frontend/auth/session implementation was found in the reviewed `TASK-FT001-003` surface.

## Reviewed Surface
- Specs/contracts: `FT-001`, `EP-001`, `requirements.md`, `doc/EndpointMap.md` auth/onboarding/status rows, `security-and-platform.md`, `api-contract.md`, `mutation-contract.md`, `IMPL-FT-001`.
- Protocols/artifacts: `.protocols/TASK-FT001-003/*`, `.tasks/TASK-FT001-003/*`, `TASK-W0-010` auth/session implementation and red-verification reports.
- Code/tests: `frontend/src/features/onboarding/**`, `frontend/src/index.ts`, `frontend/src/features/status/status-picker.ts`, `tests/e2e/onboarding/onboarding-flow.test.mjs`, backend auth/session contract files used for cross-checking.

## Findings
- Cookie-session boundary: PASS. `createOnboardingHttpClient` uses `credentials: "include"` for `/api/v1/auth/telegram`, `/api/v1/me`, `/api/v1/onboarding/state`, `/api/v1/characters/me/profile` and `/api/v1/characters/me/geo-consent`.
- Bearer/local storage fallback: PASS. No `Authorization`/Bearer header, `localStorage`, `sessionStorage`, JavaScript-readable cookie, `access_token` or token response dependency was introduced in onboarding frontend/tests.
- Raw auth/session leak: PASS. Telegram `initData` is only passed to the auth command body as `init_data`; it is not persisted, rendered, stored or returned by the mock auth response. Session response is modeled as `session: "cookie"` without token fields.
- Onboarding bypass: PASS. Map access is allowed only when frontend state has `sessionStatus === "authenticated"` and backend-provided `onboarding.completed === true`; profile, geo consent and starting status are represented as required missing-field gates.
- Geo scope: PASS. Geo consent UI does not call `navigator.geolocation`, `getCurrentPosition`, `watchPosition` or any exact-action location reporting API. Copy explicitly keeps exact geo checks backend-authoritative.
- Operation IDs: PASS. Profile, geo consent and starting-status commands send snake_case `operation_id`, matching EndpointMap/mutation-contract requirements.
- Endpoint map alignment: PASS. Auth/onboarding paths use `/api/v1` prefix and match EndpointMap rows; starting status uses the status-selection command contract shape `POST /characters/me/status` through the injected `StatusPickerClient` boundary.
- Error rendering: PASS with contract dependency. Rendered error text is HTML-escaped and `details`/`trace_id` are not exposed. The frontend trusts the API contract that `error.message` is public-safe; current W0 auth backend returns generic safe messages.
- Mobile surface: PASS. Onboarding CSS uses `100svh`, safe-area padding and fixed bottom action handling; tests cover mobile viewport state.

## Hidden Assumptions / Residual Risks
- Frontend map gating trusts `OnboardingStateResponse.completed` from backend. If a future backend/mock returns `completed: true` together with missing required fields, the UI would allow the map; backend normal-product authorization must remain authoritative. This is not a current semantic fail because the frontend is not the source of truth for onboarding completion.
- Starting status currently uses an injected `StatusPickerClient`; this task did not add a real HTTP status client. Future HTTP wiring for `/api/v1/characters/me/status` must preserve `credentials: "include"`, snake_case `operation_id` and safe error handling.
- Safe error rendering depends on the API contract and current backend behavior that `error.message` is public-safe. If future backends put raw `initData`, session ids or internals in `message`, the frontend would display the escaped text. Backend contract tests should continue to block that drift.

## Cross-Boundary Impact
- `account-and-character-onboarding` remains the owning slice; status-selection is referenced only through its existing client contract for starting status.
- No auth/session platform fallback, map-presence exact-action logic, browser geolocation, realtime, admin/moderation or shared business abstraction was added.

## Architectural / State / Operational Concerns
- No architectural drift found: the implementation stays inside Mini App frontend/ui plus HTTP client boundary.
- No state consistency break found: frontend state is a render model over backend onboarding state, not an authority that writes completion directly.
- No operational sensitive-data leak path found in reviewed frontend code; no logging path was added.

## How This Could Still Be Wrong
- A future backend endpoint or frontend integration could return inconsistent onboarding completion state and use the current UI trust boundary to visually bypass onboarding.
- A future real status HTTP client could omit `credentials: "include"` if it is not tested alongside this onboarding flow.
- A future API error could violate the public-safe `message` contract; the frontend would escape but still display the unsafe content.

## Counterproposal / Escalation
- No runtime code change or rollback is recommended for `TASK-FT001-003`.
- Add follow-up hardening when real app wiring expands beyond this render/client boundary: integration test for inconsistent onboarding state, status HTTP client credentials, and API anti-leak error-message contract coverage.
