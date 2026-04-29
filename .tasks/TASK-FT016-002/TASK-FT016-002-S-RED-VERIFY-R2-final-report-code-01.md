---
description: Repeat adversarial security/semantic verification report for TASK-FT016-002 after red-fix.
status: final
---
# TASK-FT016-002 Red Verification R2 Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-pass
- Reason: the reported `subscription_id` capability-forgery issue is resolved in the reviewed runtime path. Viewport subscription ids are server-issued, client-supplied ids are ignored, delivery/replay authorization checks the active subscription owner by both `sessionId` and `characterId`, and viewport replacement removes the prior reverse-index authorization record.

## Reviewed Surface
- Prior red report: `.tasks/TASK-FT016-002/TASK-FT016-002-S-RED-VERIFY-final-report-code-01.md`.
- Fix report: `.tasks/TASK-FT016-002/TASK-FT016-002-S-RED-FIX-final-report-code-01.md`.
- Specs/contracts: `.memory-bank/features/FT-016-realtime-sse.md`, `.memory-bank/epics/EP-005-operations-realtime-extensions.md`, `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/api-contract.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/contracts/data-model-contract.md`, `.memory-bank/invariants.md`, `doc/ARCHITECTURE.md`.
- Code/tests/helpers: `backend/src/platform/realtime-sse/index.ts`, `backend/src/slices/map-presence/application/map-marker-updated-event.ts`, `backend/src/platform/outbox/event-payload-contract.ts`, `frontend/src/platform/realtime/index.ts`, `tests/realtime/sse.test.mjs`, `tests/integration/contracts/events/map-presence-marker-updated-contract.test.mjs`.

## Verification Checks
- Server-issued id: `handleRealtimeMapViewportRequest` allocates `subscriptionId` via `createOpaqueViewportSubscriptionId(...)`; request body has no effective `subscription_id` field and JS runtime unknown fields are not read.
- Owner binding: `RealtimeMapViewportSubscription` stores `sessionId` and `characterId`; `isActiveSubscriptionForSubscriber(...)` requires both to match the current authenticated subscriber.
- Cross-session hijack denial: an attacker request containing a victim `subscription_id` receives a different server-issued id and cannot receive the victim topic.
- Replacement revocation: `replaceForCharacter(...)` deletes the previous `subscriptionsById` entry before storing the replacement, so old topic authorization fails for delivery and cursor replay.
- Replay/cursor filtering: `handleRealtimeSseRequest` filters all stored events after cursor through `isRealtimeTopicAuthorized(...)`; the R2 regression covers old-topic replay denial after replacement.
- Payload safety: `createRealtimePublisher(...)` validates outbox drafts against `EventPayloadContract`; `toSafeSseEventEnvelope(...)` rechecks allowlisted fields and recursive forbidden fields before serialization.
- Frontend token posture: realtime helpers use cookie credentials for viewport updates and do not introduce `localStorage`, `sessionStorage`, bearer token, or JS-readable token handling.
- Business-rule boundary: realtime remains a transport/topic authorization capability and does not add geo/social business decisions; map marker payload contract remains allowlisted and redacted.

## Findings
- No blocking semantic/security findings found in the reviewed R2 surface.
- Residual maintenance note: `canReceiveMapMarkerUpdatedTopic(...)` in `map-presence` remains a narrow contract helper that trusts caller-supplied active viewport ids. The actual SSE runtime path no longer uses it as an owner check and relies on the owner-bound realtime subscription store. Future callers should not treat that helper alone as proof of session ownership.

## Evidence
- PASS: `npm run build && node --test "tests/realtime/sse.test.mjs" "tests/integration/contracts/events/map-presence-marker-updated-contract.test.mjs"`
- Test result: 18 passed, 0 failed.

## How This Could Still Be Wrong
- If a future publisher bypasses `createRealtimePublisher(...)`/`toSafeSseEventEnvelope(...)` or authorizes map viewport topics without the owner-bound `RealtimeMapViewportSubscriptionStore`, the original class of bug could reappear.
- Full viewport/visibility/block-graph correctness still depends on future map-presence event-producing tasks honoring the `map.*` EventPayloadSpec and publishing only already-authorized/redacted events.

## Counterproposal / Escalation
- No escalation required for TASK-FT016-002.
- Keep owner-bound subscription store authorization as the only approved runtime path for `map:viewport:{subscription_id}` SSE delivery/replay.
