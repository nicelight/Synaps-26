---
description: Repeat adversarial semantic/security verification report for TASK-FT002-004 after semantic fix.
status: final
---
# TASK-FT002-004 RED-VERIFY R2 Report

## Semantic Verdict
- semantic-pass.

## Scope Checked
- Owning slice: `map-presence`.
- Contours: Internal Event readiness and Realtime contract readiness; SSE transport remains out of scope.
- Touched layers reviewed: `backend/src/platform/outbox`, `backend/src/slices/map-presence/application`, integration contract tests and security/mutation contracts.
- No runtime code was modified during this verification pass.

## Findings
- No semantic/security blocker found after the semantic fix.
- The original R1 failure is resolved: forbidden field names and forbidden field-name patterns are now checked recursively across nested objects and arrays before `OutboxEvent` draft serialization completes.
- Legitimate nested safe map marker DTO fields still serialize: `display_location`, `beam` and `status_preview` pass when they contain the expected safe DTO shape.
- No new `EventPayloadSpec` drift or scope creep found: `map.marker_updated` still uses the existing `map.*` group, `map:viewport:{subscription_id}` topic, map-presence producer source and the same top-level payload field contract; no SSE transport, outbox worker, frontend realtime or broader map behavior was introduced.

## Evidence
- Source review: `backend/src/platform/outbox/event-payload-contract.ts` now merges global forbidden names with event-specific forbidden names and traverses arrays/objects recursively in `findForbiddenField`.
- Source review: `backend/src/slices/map-presence/application/map-marker-updated-event.ts` still emits only `map.marker_updated` drafts from marker DTO fields and validates through the platform outbox contract before returning the draft.
- Test review: `tests/integration/contracts/events/map-presence-marker-updated-contract.test.mjs` covers nested `verifiedLocation`, nested `status_preview.initData`, nested array `accessToken`, safe nested DTO serialization, topic authorization and opaque topic ids.
- Contract review: `.memory-bank/contracts/security-and-platform.md` and `.memory-bank/contracts/mutation-contract.md` explicitly require recursive forbidden-field rejection across nested objects and arrays.

## Commands Run
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `node --test "tests/integration/contracts/events/map-presence-marker-updated-contract.test.mjs"`: PASS, 7/7 subtests.
- Custom adversarial repro against `dist/backend/src/index.js`: PASS; rejected `status_preview.initData`, `display_location.verifiedLocation` and nested array `accessToken` with `OUTBOX_PAYLOAD_FORBIDDEN_FIELD`; accepted legitimate safe nested DTO payload.

## Residual Risks
- Nested positive schema validation remains intentionally shallow: non-forbidden extra nested keys under allowed top-level objects are not generally rejected by the platform helper. This is not a new drift from the requested semantic fix because the current contract fix targets recursive forbidden-field enforcement, and the map marker DTO producer constructs the legitimate DTO shape field-by-field upstream.
- FT-016 must still perform delivery-time authorization, viewport intersection, cursor replay authorization and recipient-specific SSE payload reduction.

## How This Could Still Be Wrong
- If future event producers pass untrusted arbitrary nested objects into allowed top-level payload fields without a narrower per-event DTO validator, safe-but-unapproved nested metadata could be serialized. That should be handled by future per-event schema work already tracked as a later implementation-level detail.

## Counterproposal / Escalation Path
- No blocking escalation for TASK-FT002-004.
- For future event-producing tasks, consider adding per-event nested schema validators when payloads include nested user-controlled objects beyond simple safe DTOs.
