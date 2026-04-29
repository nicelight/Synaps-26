---
description: Adversarial semantic verification report for TASK-FT007-003 District Chat UI.
status: final
---
# TASK-FT007-003 Red Verification Report

## SEMANTIC_VERDICT
pass

## Scope
- Reviewed specs and contracts: `FT-007`, `EP-002`, `REQ-011`, `api-contract`, `security-and-platform`, `mutation-contract`, `data-model-contract`, `EndpointMap` district-chat section.
- Reviewed task artifacts: `.protocols/TASK-FT007-003/{context,plan,progress,verification,handoff}.md` and `.tasks/TASK-FT007-003/*`.
- Reviewed implementation: `frontend/src/features/district-chat/**`, `tests/e2e/district-chat/**`, and district-chat backend contract files under `backend/src/slices/district-chat/**`.

## Findings
- No semantic-fail findings.

## Adversarial Checks
- Stale/outside/accuracy denied states: PASS. `createDistrictChatState` disables the composer for every state except `allowed` and when no current district exists; tests cover `stale`, `outside`, `accuracy-low`, and `denied`.
- Composer contract: PASS. `SendDistrictMessageRequest` and the tested send payload include `operation_id`, `message_id`, `message_type`, and `body`.
- Backend authority: PASS. Frontend only reflects injected `write_access.state`; district containment and verified-location authorization remain in backend `assertCanWriteDistrictChat`.
- Direct geolocation usage: PASS. No `navigator.geolocation`, `getCurrentPosition`, `watchPosition`, raw `coords`, auth token storage, or EventSource/realtime subscription usage exists in `frontend/src/features/district-chat/**`.
- Raw location proof leakage: PASS. District chat UI types do not expose `verified_location`, exact coordinates, `location_proof`, or anti-cheat evidence. Accuracy/freshness fields are self UI decision metadata only and are not rendered as raw proof.
- Frontend-invented authorization: PASS. The UI gates the composer for UX, but backend remains authoritative; the send helper delegates to the injected client/backend and maps backend-safe error codes to copy.
- Unsafe error leaks: PASS. Unknown client errors collapse to `DISTRICT_WRITE_FORBIDDEN`; rendered feedback escapes HTML and exposes stable safe codes/copy only.
- Mobile fixed composer: PASS. CSS uses `100svh`, fixed bottom composer, and `env(safe-area-inset-bottom)`; tests assert the mobile-safe primitives.
- Realtime/auth scope creep: PASS. Task implementation does not add realtime, SSE, bearer auth, local/session storage, or Telegram init data handling.

## Residual Risks
- This task is a frontend model/static renderer, not full runtime integration. A future event-handler/wiring task must preserve the disabled-composer guard and keep backend authorization authoritative.
- The current static tests assert safe layout primitives, not actual Android/iOS Telegram WebView keyboard behavior.

## Evidence
- `frontend/src/features/district-chat/district-chat.ts`: write state model, composer disabled rule, send payload, safe error mapping, HTML escaping and CSS safe-area layout.
- `tests/e2e/district-chat/district-chat-ui.test.mjs`: persistent history, payload contract, denied feedback, no geolocation string, denied state coverage and layout assertions.
- `backend/src/slices/district-chat/application/district-message-command.ts`: backend verified-location containment, stale/suspicious/accuracy denial and idempotency contract.
