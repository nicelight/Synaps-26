import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const now = new Date("2026-04-29T14:00:00.000Z");

test("Realtime outbox bridge publishes only contract-approved events to authorized SSE subscribers", () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-realtime", telegramUserId: "tg-realtime" }, { now, sessionId: "session-realtime" });
  const viewportSubscriptions = backend.createInMemoryRealtimeMapViewportSubscriptionStore([
    {
      subscriptionId: "vp_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      sessionId: "session-realtime",
      characterId: "char-realtime",
      bbox: { west: 37.5, south: 55.7, east: 37.7, north: 55.8 },
      zoom: 14,
      updatedAt: now
    }
  ]);
  const realtimeEvents = backend.createInMemoryRealtimeEventStore();
  const publisher = backend.createRealtimePublisher({ events: realtimeEvents, now: () => now });
  const outboxEvents = backend.createInMemoryOutboxEventStore();
  const contracts = backend.createEventPayloadContractRegistry([backend.mapMarkerUpdatedPayloadContract]);
  const draft = backend.createMapMarkerUpdatedOutboxDraft({
    marker: {
      marker_id: "marker-realtime",
      character_id: "char-marker",
      display_location: { lat: 55.7512, lon: 37.6184 },
      display_precision_meters: 50,
      beam: { inner_point_color: "female" },
      status_preview: { text: "safe preview" },
      revision: "11"
    },
    viewportSubscriptionId: "vp_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    occurredAt: now
  });
  outboxEvents.append(draft, { id: "outbox-map-1", createdAt: now });

  const bridgeResult = backend.publishPendingOutboxEventsToRealtime({
    outboxEvents,
    realtimePublisher: publisher,
    contracts,
    now
  });
  const sseResult = backend.handleRealtimeSseRequest({
    headers: { cookie: "synaps_session=session-realtime" },
    dependencies: {
      sessions,
      events: realtimeEvents,
      resolveCharacterId: () => "char-realtime",
      authorizeTopic: backend.createRealtimeTopicAuthorizer({ viewportSubscriptions }),
      now
    }
  });

  assert.deepEqual(bridgeResult.failed, []);
  assert.deepEqual(bridgeResult.published.map((event) => event.eventId), ["outbox-map-1"]);
  assert.equal(outboxEvents.get("outbox-map-1").status, "published");
  assert.equal(outboxEvents.get("outbox-map-1").publishedAt.toISOString(), now.toISOString());
  assert.deepEqual(sseResult.events.map((event) => event.event_id), ["outbox-map-1"]);
  assert.equal(sseResult.events[0].revision, 11);
  assert.equal(sseResult.body.includes("verified_location"), false);
});

test("Realtime outbox bridge fails closed when event contract is missing", () => {
  const realtimeEvents = backend.createInMemoryRealtimeEventStore();
  const outboxEvents = backend.createInMemoryOutboxEventStore();
  outboxEvents.append({
    eventType: "unknown.event",
    owningSlice: "unknown-slice",
    eventGroup: "unknown.*",
    topicKey: "character:char-1:self",
    payload: { character_id: "char-1", revision: "1" },
    producerSource: "unknown.application"
  }, { id: "outbox-missing-contract", createdAt: now });

  const result = backend.publishPendingOutboxEventsToRealtime({
    outboxEvents,
    realtimePublisher: backend.createRealtimePublisher({ events: realtimeEvents, now: () => now }),
    contracts: backend.createEventPayloadContractRegistry([]),
    now
  });

  assert.deepEqual(result.published, []);
  assert.deepEqual(result.failed, [{ outboxEventId: "outbox-missing-contract", reason: "EVENT_PAYLOAD_CONTRACT_MISSING" }]);
  assert.equal(outboxEvents.get("outbox-missing-contract").status, "failed");
  assert.deepEqual(realtimeEvents.listAfter(null), []);
});

test("Realtime outbox bridge rejects forbidden payload fields before SSE exposure", () => {
  const realtimeEvents = backend.createInMemoryRealtimeEventStore();
  const outboxEvents = backend.createInMemoryOutboxEventStore();
  outboxEvents.append({
    eventType: "map.marker_updated",
    owningSlice: "map-presence",
    eventGroup: "map.*",
    topicKey: "map:viewport:vp_bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    payload: {
      marker_id: "marker-bad",
      character_id: "char-marker",
      display_location: { lat: 55.7512, lon: 37.6184, verifiedLocation: { lat: 55.751244, lon: 37.618423 } },
      display_precision_meters: 50,
      beam: { inner_point_color: "female" },
      status_preview: { text: "safe" },
      visibility_state: "visible",
      revision: "1",
      occurred_at: now.toISOString()
    },
    producerSource: "map-presence.application"
  }, { id: "outbox-forbidden", createdAt: now });

  const result = backend.publishPendingOutboxEventsToRealtime({
    outboxEvents,
    realtimePublisher: backend.createRealtimePublisher({ events: realtimeEvents, now: () => now }),
    contracts: backend.createEventPayloadContractRegistry([backend.mapMarkerUpdatedPayloadContract]),
    now
  });

  assert.deepEqual(result.published, []);
  assert.deepEqual(result.failed, [{ outboxEventId: "outbox-forbidden", reason: "OUTBOX_PAYLOAD_FORBIDDEN_FIELD" }]);
  assert.equal(outboxEvents.get("outbox-forbidden").status, "failed");
  assert.deepEqual(realtimeEvents.listAfter(null), []);
});
