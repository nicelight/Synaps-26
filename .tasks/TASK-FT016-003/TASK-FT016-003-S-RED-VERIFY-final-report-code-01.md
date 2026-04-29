---
description: Adversarial security/semantic verification report for TASK-FT016-003.
status: final
---
# TASK-FT016-003 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass
- No disciplined-but-wrong realtime/outbox implementation was found in the reviewed surface.

## Reviewed Surface
- Specs/contracts: `FT-016`, `EP-005`, `IMPL-FT-016`, `security-and-platform.md`, `mutation-contract.md`, `data-model-contract.md`, `requirements.md` and `doc/ARCHITECTURE.md` realtime/internal-event contours.
- Protocols/artifacts: `.protocols/TASK-FT016-003/*`, `.tasks/TASK-FT016-003/TASK-FT016-003-S-IMPL-final-report-code-01.md`.
- Prior red reports: `TASK-FT016-001-S-RED-VERIFY-final-report-code-01.md`, `TASK-FT016-002-S-RED-VERIFY-final-report-code-01.md`, `TASK-FT016-002-S-RED-FIX-final-report-code-01.md`, `TASK-FT016-002-S-RED-VERIFY-R2-final-report-code-01.md`.
- Code/tests: `backend/src/platform/outbox/outbox-event-store.ts`, `backend/src/platform/outbox/event-payload-contract.ts`, `backend/src/platform/realtime-sse/index.ts`, `backend/src/slices/map-presence/application/map-marker-updated-event.ts`, `tests/integration/contracts/events/realtime-outbox-integration.test.mjs`, `tests/realtime/sse.test.mjs`.

## Findings
- Missing contract does not publish: `publishPendingOutboxEventsToRealtime` resolves the `EventPayloadContract` before calling `RealtimePublisher`; missing contracts are marked `failed` with `EVENT_PAYLOAD_CONTRACT_MISSING` and no realtime event is appended.
- Forbidden payload does not partially publish: `createRealtimePublisher.publish` validates with `assertOutboxEventDraftMatchesContract` before `events.append`; invalid top-level or nested forbidden fields throw before append, and the bridge marks the outbox record `failed`.
- Failed events are terminal in the current store: `listPending` returns only `pending`, while `markFailed` changes status to `failed`; rejected events are not retried forever by this bridge and are not marked `published`.
- Authorized delivery is not bypassed by the publisher: publisher appends a validated stored event only; `handleRealtimeSseRequest` still filters every stored event through delivery-time topic authorization before serialization.
- Topic authorization fix from `TASK-FT016-002` remains intact: `map:viewport:{subscription_id}` authorization checks the server-issued subscription id against both current `sessionId` and `characterId`, and replacement removes the previous reverse-index entry.
- Unsafe event names/topics are rejected by contracts: event type, owning slice, event group and topic key pattern are checked before realtime append; map viewport topic ids remain URL-safe and server-issued on the subscription path.
- Realtime does not own business rules: reviewed realtime code handles auth, cursor/resync, topic filtering, payload safety and bridge mechanics; map/social/domain visibility decisions remain in slice contracts or authorizer hooks.
- Fail-closed evidence exists: targeted tests cover approved delivery, missing-contract denial, forbidden nested payload rejection, unauthorized replay denial and cross-session viewport hijack denial.

## Hidden Assumptions / Residual Risks
- The bridge is an in-process MVP primitive, not a durable concurrent worker. A future DB-backed poller must add atomic claim/lease semantics before parallel consumers are introduced; otherwise duplicate publish/status races could appear outside this task scope.
- The self-topic shortcut still trusts producers to emit correct `character:{id}:self` topics and safe event payloads. Current producer contracts and recursive forbidden-field validation are the intended guardrail.
- Current contract registry is caller-supplied. Production wiring must ensure only approved project contracts are registered and that new event types cannot be routed through an overly broad contract.

## Cross-Boundary Impact
- No new product slice business rules or shared business abstractions were added.
- The bridge preserves the separation between internal `OutboxEvent` validation and user-visible SSE delivery-time authorization.
- No Redis, external queue, broker, token fallback, DB migration or frontend auth posture change was introduced.

## State / Operational Concerns
- Current status transitions are `pending -> published` on successful validated append and `pending -> failed` on missing/invalid contract. This is consistent with fail-closed semantics for non-publishable events.
- There is no evidence that an invalid event can be both appended and marked failed in the provided store/runtime path.
- Future durable outbox implementation should treat publish+mark as a carefully designed operational boundary with idempotent event ids and worker leases.

## How This Could Still Be Wrong
- If a future caller bypasses `publishPendingOutboxEventsToRealtime` or `createRealtimePublisher` and writes directly to the realtime event store with unchecked `allowedPayloadFields`, the payload contract could be bypassed.
- If future topic authorizers reintroduce client-supplied map viewport ids or staff access on normal chat topics, previous semantic failures could recur.

## Counterproposal / Escalation
- No runtime code change or rollback is recommended for `TASK-FT016-003`.
- Before implementing a durable DB worker, create a follow-up task for atomic claim/lease/idempotent publish semantics and concurrency tests.
