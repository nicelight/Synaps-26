---
description: Verification log for TASK-FT002-004 Map Presence Realtime Readiness.
status: active
---
# TASK-FT002-004 Verification

## Evidence
- `npm run lint`: PASS.
- `npm run typecheck`: PASS after resolving an export-name ambiguity with existing onboarding `OutboxEventDraft`.
- `npm test`: PASS; includes 5 new `map.marker_updated` integration contract subtests.

## Contract Coverage
- Allowed payload field serialization: PASS.
- Forbidden raw `verified_location` and raw report input rejection: PASS.
- Nested forbidden location field rejection: PASS.
- Authorized active viewport topic: PASS.
- Unauthenticated, mismatched subscription and invalid topic denial: PASS.

## Verdict
- PASS.

## RED-VERIFY
- SEMANTIC_VERDICT: semantic-fail.
- Reason: `map.marker_updated` contract validation allowlists only top-level payload fields and does not apply the global forbidden-field set to nested allowed objects; current runtime accepts nested forbidden payload such as `status_preview.initData`.

## RED-VERIFY-R2
- SEMANTIC_VERDICT: semantic-pass.
- Reason: semantic-fix applies global and event-specific forbidden field names/patterns recursively across nested objects and arrays before outbox draft serialization. Targeted tests and adversarial repros reject nested `status_preview.initData`, `display_location.verifiedLocation` and nested array `accessToken`; legitimate nested safe map marker DTO fields still pass. No new `EventPayloadSpec` drift or SSE/outbox scope creep found.
