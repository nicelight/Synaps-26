---
description: Adversarial security/semantic verification report for TASK-FT016-002.
status: final
---
# TASK-FT016-002 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-fail
- Reason: viewport topic authorization can be forged by choosing another active `subscription_id`; the topic id is client-supplied and not server-generated or bound to the creating session/character beyond the mutable per-character active list.

## Reviewed Surface
- Specs/contracts: `FT-016`, `EP-005`, `IMPL-FT-016`, `security-and-platform.md`, `mutation-contract.md`, `api-contract.md`, `invariants.md`, `doc/ARCHITECTURE.md` realtime/internal-event contours.
- Prior red report: `.tasks/TASK-FT016-001/TASK-FT016-001-S-RED-VERIFY-final-report-code-01.md`.
- Protocols/artifacts: `.protocols/TASK-FT016-002/*`, `.tasks/TASK-FT016-002/TASK-FT016-002-S-IMPL-final-report-code-01.md`.
- Code/tests: `backend/src/platform/realtime-sse/index.ts`, `backend/src/slices/map-presence/application/map-marker-updated-event.ts`, `backend/src/platform/outbox/event-payload-contract.ts`, `frontend/src/platform/realtime/index.ts`, `tests/realtime/sse.test.mjs`, `tests/integration/contracts/events/map-presence-marker-updated-contract.test.mjs`.

## Findings
- Critical: forged viewport subscription is possible. `handleRealtimeMapViewportRequest` accepts `body.subscription_id` directly, stores it for the authenticated character, and returns `map:viewport:{subscription_id}`. `canReceiveRealtimeMapViewportTopic`/`createRealtimeTopicAuthorizer` then authorize any event whose topic id is in the caller's active subscription ids. If attacker B submits the same `subscription_id` as victim A, B's active list contains A's topic id and B receives `map.marker_updated` events published to that topic. There is no server-generated nonce, owner binding, uniqueness check, HMAC, expiry, or event-time subscription owner check.
- High: topic ids are treated as opaque by regex only, not by entropy or origin. Tests use predictable examples such as `viewport_active`, `viewport_new`, and `viewport_publish`; the code would accept `victimViewport123` equally. This does not satisfy the security intent behind opaque transport topics when the id itself is the authorization capability.
- High: viewport replacement only removes the old id from the replacing character's active list. It does not protect against another character independently registering the old or new id. Therefore replacement semantics do not reliably revoke old topics globally and cannot prevent replay/delivery to a forged subscriber.
- No confirmed issue: publisher payload safety is mostly correct for the reviewed path. `createRealtimePublisher` calls `assertOutboxEventDraftMatchesContract`, and SSE serialization rechecks allowlist plus recursive forbidden fields.
- No confirmed issue: frontend realtime helpers do not add bearer/localStorage/sessionStorage token fallback; viewport requests use `credentials: "include"`.
- No confirmed issue: realtime code does not embed map geo business rules beyond syntactic bbox validation; visibility/geo intersection remains outside realtime.

## Cross-Boundary Impact
- The break crosses `map-presence` and `realtime-sse`: map-presence events are safe only if `map:viewport:{subscription_id}` is an unforgeable authorization handle, but realtime currently lets any authenticated character claim that handle.
- It weakens `security-and-platform.md` topic rules requiring current viewport authorization and no historical replay outside new scope.

## State / Data Consistency Concerns
- Subscription state is keyed only by character and contains a client-selected id. There is no reverse index from `subscription_id` to owning character/session, so authorization cannot distinguish legitimate owner from a colliding claimant.
- Reconnect cursor filtering applies the same flawed topic authorization; once a forged id is active, old events after cursor for that topic can be delivered to the wrong character.

## Operational Concerns
- Topic ids may appear in client state, SSE bodies, logs or browser devtools. Because the id functions as a bearer capability, leakage or prediction becomes authorization bypass.
- The current tests prove only active-id matching, not non-forgeability or cross-character collision denial.

## How This Could Still Be Wrong
- If a future, not-yet-implemented publisher only emits events after reading the current subscription store and checking the subscription owner, the exploit could be mitigated at publish time. That owner binding is not present in the reviewed implementation, and the current `RealtimePublisher`/event store accepts a topic key without consulting subscription ownership.

## Counterproposal / Escalation
- Do not close `TASK-FT016-002` as semantically safe until fixed.
- Minimal fix direction: server generates high-entropy `subscription_id` on viewport request, ignores client-provided ids, stores owner/session binding and expiry, and delivery authorization checks topic id against a subscription record owned by the subscriber. Add regression tests for cross-character collision/claim denial and reconnect replay denial after replacement.
