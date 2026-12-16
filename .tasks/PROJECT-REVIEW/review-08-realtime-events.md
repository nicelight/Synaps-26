# Review 08: realtime SSE / outbox / events

Дата: 2026-04-29

Scope: realtime SSE, outbox bridge, event payload contracts, topic authorization, cursor/replay behavior.

## Findings

### CRITICAL: SSE delivery and replay are not durable

Refs: `backend/src/platform/realtime-sse/index.ts:193-209`, `backend/src/platform/realtime-sse/index.ts:236-274`, `backend/src/platform/outbox/outbox-event-store.ts:26-54`, `backend/src/db/migrations/0001_platform_baseline.ts:27-36`

Realtime events live only in `createInMemoryRealtimeEventStore`. The outbox bridge publishes a pending outbox record into that in-memory store and then marks the outbox record as `published`. After process restart, deploy, worker crash or memory loss, already published events are gone and cannot be replayed by cursor.

This blocks production realtime: a client can miss events permanently even though outbox says they were published.

Expected: either durable realtime replay storage, or outbox remains the replay source until clients can safely resync, with clear retention/cursor semantics.

### CRITICAL: SSE handler is a finite batch response, not a live SSE stream

Refs: `backend/src/platform/realtime-sse/index.ts:308-334`, `backend/src/platform/realtime-sse/index.ts:427-429`

`handleRealtimeSseRequest` serializes currently available events into one string and returns. There is no open connection lifecycle, no keepalive, no waiting for new events, no disconnect handling and no backpressure/flush path.

This does not satisfy SSE realtime delivery. It behaves like a polling snapshot formatted as SSE.

Expected: production path must keep the connection open and stream newly authorized events, or explicitly mark this as test-only and block release until real SSE lifecycle exists.

### HIGH: Cursor-expired detection fails when the event store is empty

Refs: `backend/src/platform/realtime-sse/index.ts:431-435`, `backend/src/platform/realtime-sse/index.ts:320-327`

`shouldRequireResync` returns `false` for an unknown cursor when `oldestEvent() === null`. After restart/retention cleanup, a reconnect with an old cursor receives an empty 200 response instead of `realtime.resync_required`.

This is a replay leak by omission: the client can keep a stale cursor and never know it must reload current state via query endpoints.

Expected: any non-empty unknown cursor should force resync unless the server can prove the cursor is still valid and there are no newer authorized events.

### HIGH: EventPayloadContract does not include recipient/topic authorization as contract data

Refs: `backend/src/platform/outbox/event-payload-contract.ts:3-10`, `backend/src/platform/outbox/outbox-event-store.ts:57-67`, `backend/src/platform/realtime-sse/index.ts:378-400`

The contract only stores event type, owning slice, group, allowed fields, forbidden fields and topic regex. It does not store recipient authorization rules, topic semantics, exposure level, or required auth tests from the EventPayloadSpec.

Delivery authorization is an optional callback. The default authorizer only allows `character:{own}:self`; all other sensitive topics depend on ad-hoc integration code outside the contract registry.

This is a missing contract blocker: an event can be “contract-approved” by payload shape but still have no durable, testable authorization rule.

Expected: EventPayloadSpec/registry should bind event type to recipient authorization policy or explicit policy adapter, and missing policy must fail closed before SSE exposure.

### HIGH: Durable outbox DB schema does not match the platform outbox/realtime contract

Refs: `backend/src/db/migrations/0001_platform_baseline.ts:27-36`, `backend/src/platform/outbox/event-payload-contract.ts:12-19`, `backend/src/platform/realtime-sse/index.ts:236-274`

The DB table has `event_type`, `aggregate_type`, `aggregate_id`, `payload`, `status`, `created_at`, `published_at`. The platform draft needed by realtime has `owningSlice`, `eventGroup`, `topicKey` and `producerSource`.

There is no durable store implementation that can reconstruct the platform `OutboxEventDraft` safely from DB rows. In practice the bridge only works with the in-memory store used by tests.

Expected: persisted outbox rows must include the fields required for contract validation and topic authorization, or the bridge must derive them through an explicit durable mapping that fails closed.

### HIGH: Nested payload allowlisting is too shallow for sensitive SSE payloads

Refs: `backend/src/platform/outbox/event-payload-contract.ts:28-82`, `backend/src/platform/outbox/event-payload-contract.ts:105-123`, `backend/src/slices/map-presence/application/map-marker-updated-event.ts:61-70`, `backend/src/slices/glade-chat/application/glade-chat-events.ts:98-114`, `backend/src/slices/congress-chat/application/congress-events.ts:61-72`

`assertPayloadAllowlist` checks only top-level keys. Allowed object fields like `display_location`, `beam`, `status_preview`, `media`, `author_public` can contain extra nested fields unless they happen to match forbidden names/patterns.

The global forbidden list also does not cover common raw Telegram id names like `telegramUserId` / `telegram_user_id`. Some slice contracts add `telegram_id`, but this is not global and does not catch all common variants.

This can leak sensitive nested data through otherwise allowlisted objects.

Expected: per-event nested schemas or recursive allowlists for object fields, plus global forbidden aliases for raw Telegram ids and other sensitive identifiers.

### MEDIUM: Topic authorization helpers are fragmented and not composed into realtime delivery

Refs: `backend/src/slices/glade-chat/application/glade-chat-events.ts:175-224`, `backend/src/slices/family-foundation/application/family-events.ts:241-264`, `backend/src/slices/congress-chat/application/congress-events.ts:92-101`, `backend/src/slices/district-chat/application/district-chat-events.ts:91-100`, `backend/src/slices/friendship/application/friendship-events.ts:101-118`, `backend/src/slices/moderation-and-safety/application/moderation-events.ts:127-142`, `backend/src/platform/realtime-sse/index.ts:378-400`

Slices define separate `canReceive...Topic` helpers, but the realtime platform does not provide a central deny-by-default composer that uses them by event type/topic. The only built-in composition is viewport subscription plus optional external callback.

This creates integration risk: adding a new event type can pass payload tests but never be delivered, or be delivered by an overly broad custom callback.

Expected: a central topic authorizer registry by event group/type, with explicit missing-authorizer failure for SSE-exposed events.

### MEDIUM: Map viewport topic authorization checks subscription ownership, not actual viewport visibility at delivery time

Refs: `backend/src/platform/realtime-sse/index.ts:403-412`, `backend/src/slices/map-presence/application/map-marker-updated-event.ts:59-70`, `backend/src/slices/map-presence/application/map-marker-updated-event.ts:96-105`

Realtime authorizes `map:viewport:{subscriptionId}` by active subscription id/session. It does not verify that the marker still belongs inside the current bbox or passes current visibility/block/privacy policy at delivery time.

The design assumes producers only emit safe marker events for that viewport. That may be acceptable as an adapter contract, but it is not enforced in realtime and should be explicitly tested at the producer/adapter boundary.

Expected: either delivery-time viewport/visibility validation, or a durable adapter contract proving each emitted map event was generated from current server-side viewport visibility rules.

## Notes

- Business logic in realtime transport was not found beyond technical viewport validation and subscription ownership checks.
- Redis/external broker usage was not found, which matches MVP constraints.
- Existing tests cover useful happy-path and fail-closed cases, but they mostly exercise in-memory stores and custom authorizers, so they do not remove the production blockers above.
