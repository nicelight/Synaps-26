import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const frontend = await import(pathToFileURL(path.join(root, "dist/frontend/src/index.js")).href);

const now = new Date("2026-04-29T08:00:00.000Z");

test("SSE rejects unauthenticated requests with public-safe error envelope", () => {
  const result = backend.handleRealtimeSseRequest({
    headers: {},
    dependencies: {
      sessions: backend.createInMemoryAuthSessionStore(),
      events: backend.createInMemoryRealtimeEventStore(),
      resolveCharacterId: () => "char-never",
      now
    },
    traceId: "trace-sse-auth"
  });

  assert.equal(result.status, 401);
  assert.deepEqual(result.body, {
    error: {
      code: "SSE_AUTH_REQUIRED",
      message: "SSE subscription requires an authenticated character session.",
      details: {}
    },
    trace_id: "trace-sse-auth"
  });
});

test("SSE applies delivery-time topic authorization and does not leak unauthorized payloads", () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-1", telegramUserId: "tg-1" }, { now, sessionId: "session-1" });
  const events = backend.createInMemoryRealtimeEventStore([
    event({ eventId: "evt-1", topicKey: "character:char-1:self", payload: { character_id: "char-1", revision: 1 } }),
    event({ eventId: "evt-2", topicKey: "glade:private-2", payload: { chat_id: "private-2", message_id: "msg-secret", revision: 2 } }),
    event({ eventId: "evt-3", topicKey: "glade:public-3", payload: { chat_id: "public-3", message_id: "msg-visible", revision: 3 } })
  ]);

  const result = backend.handleRealtimeSseRequest({
    headers: { cookie: "synaps_session=session-1" },
    dependencies: {
      sessions,
      events,
      resolveCharacterId: () => "char-1",
      authorizeTopic: ({ event: storedEvent }) => storedEvent.topicKey === "glade:public-3",
      now
    }
  });

  assert.equal(result.status, 200);
  assert.deepEqual(result.events.map((sseEvent) => sseEvent.event_id), ["evt-1", "evt-3"]);
  assert.equal(result.events[0].created_at, "2026-04-29T08:00:00.000Z");
  assert.equal("occurred_at" in result.events[0], false);
  assert.equal(result.events[0].topic_key, "character:char-1:self");
  assert.equal(result.body.includes("msg-secret"), false);
  assert.equal(result.body.includes("glade:private-2"), false);
});

test("SSE reconnect uses query cursor and Last-Event-ID header", () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-2", telegramUserId: "tg-2" }, { now, sessionId: "session-2" });
  const events = backend.createInMemoryRealtimeEventStore([
    event({ eventId: "evt-10", topicKey: "character:char-2:self", payload: { character_id: "char-2", revision: 10 } }),
    event({ eventId: "evt-11", topicKey: "character:char-2:self", payload: { character_id: "char-2", revision: 11 } }),
    event({ eventId: "evt-12", topicKey: "character:char-2:self", payload: { character_id: "char-2", revision: 12 } })
  ]);

  const byQuery = backend.handleRealtimeSseRequest({
    headers: { cookie: "synaps_session=session-2" },
    query: { cursor: "evt-10" },
    dependencies: { sessions, events, resolveCharacterId: () => "char-2", now }
  });
  const byHeader = backend.handleRealtimeSseRequest({
    headers: { cookie: "synaps_session=session-2", "Last-Event-ID": "evt-11" },
    dependencies: { sessions, events, resolveCharacterId: () => "char-2", now }
  });

  assert.equal(byQuery.status, 200);
  assert.deepEqual(byQuery.events.map((sseEvent) => sseEvent.event_id), ["evt-11", "evt-12"]);
  assert.equal(byHeader.status, 200);
  assert.deepEqual(byHeader.events.map((sseEvent) => sseEvent.event_id), ["evt-12"]);
});

test("SSE expired cursor returns resync-required envelope", () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-3", telegramUserId: "tg-3" }, { now, sessionId: "session-3" });
  const events = backend.createInMemoryRealtimeEventStore([
    event({ eventId: "evt-current", topicKey: "character:char-3:self", payload: { character_id: "char-3", revision: 1 } })
  ]);

  const result = backend.handleRealtimeSseRequest({
    headers: { cookie: "synaps_session=session-3" },
    query: { cursor: "evt-too-old" },
    dependencies: { sessions, events, resolveCharacterId: () => "char-3", now }
  });

  assert.equal(result.status, 200);
  assert.equal(result.events.length, 1);
  assert.equal(result.events[0].event_type, "realtime.resync_required");
  assert.deepEqual(result.events[0].payload, { reason: "cursor_expired", code: "SSE_CURSOR_EXPIRED" });
});

test("SSE envelope rejects non-allowlisted or forbidden fields before serialization", () => {
  assert.throws(
    () => backend.toSafeSseEventEnvelope(event({ payload: { character_id: "char-4", access_token: "secret" } })),
    (error) => error.code === "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" || error.code === "OUTBOX_PAYLOAD_FORBIDDEN_FIELD"
  );
});

test("map viewport subscription requires cookie session and stores one active opaque topic", () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-4", telegramUserId: "tg-4" }, { now, sessionId: "session-4" });
  const viewportSubscriptions = backend.createInMemoryRealtimeMapViewportSubscriptionStore();

  const result = backend.handleRealtimeMapViewportRequest({
    headers: { cookie: "synaps_session=session-4" },
    body: viewportBody(),
    dependencies: {
      sessions,
      viewportSubscriptions,
      resolveCharacterId: () => "char-4",
      now
    },
    traceId: "trace-viewport"
  });

  assert.equal(result.status, 200);
  assert.match(result.body.subscription_id, /^vp_[A-Fa-f0-9]{32}$/);
  assert.deepEqual(result.body, {
    subscription_id: result.body.subscription_id,
    topic_key: `map:viewport:${result.body.subscription_id}`,
    resync_required: true
  });
  assert.deepEqual(viewportSubscriptions.listActiveSubscriptionIds("char-4"), [result.body.subscription_id]);
  assert.equal(viewportSubscriptions.getForCharacter("char-4").characterId, "char-4");
  assert.equal(viewportSubscriptions.getForCharacter("char-4").sessionId, "session-4");
});

test("map viewport subscription rejects invalid viewport and ignores client-supplied topic ids", () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-5", telegramUserId: "tg-5" }, { now, sessionId: "session-5" });
  const viewportSubscriptions = backend.createInMemoryRealtimeMapViewportSubscriptionStore();

  const clientSuppliedTopic = backend.handleRealtimeMapViewportRequest({
    headers: { cookie: "synaps_session=session-5" },
    body: { ...viewportBody(), subscription_id: "55.7512,37.6184" },
    dependencies: { sessions, viewportSubscriptions, resolveCharacterId: () => "char-5", now },
    traceId: "trace-client-topic"
  });
  const invalidBbox = backend.handleRealtimeMapViewportRequest({
    headers: { cookie: "synaps_session=session-5" },
    body: viewportBody({ bbox: { west: 30, south: 50, east: 20, north: 60 } }),
    dependencies: { sessions, viewportSubscriptions, resolveCharacterId: () => "char-5", now },
    traceId: "trace-invalid-bbox"
  });

  assert.equal(clientSuppliedTopic.status, 200);
  assert.notEqual(clientSuppliedTopic.body.subscription_id, "55.7512,37.6184");
  assert.equal(invalidBbox.status, 400);
  assert.equal(invalidBbox.body.error.details.reason, "REALTIME_VIEWPORT_BBOX_INVALID");
  assert.deepEqual(viewportSubscriptions.listActiveSubscriptionIds("char-5"), [clientSuppliedTopic.body.subscription_id]);
});

test("SSE authorizer delivers only active map viewport topics and denies historical replay after replacement", () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-6", telegramUserId: "tg-6" }, { now, sessionId: "session-6" });
  const viewportSubscriptions = backend.createInMemoryRealtimeMapViewportSubscriptionStore();
  const oldSubscription = backend.handleRealtimeMapViewportRequest({
    headers: { cookie: "synaps_session=session-6" },
    body: viewportBody(),
    dependencies: { sessions, viewportSubscriptions, resolveCharacterId: () => "char-6", now }
  });
  assert.equal(oldSubscription.status, 200);
  const newSubscription = backend.handleRealtimeMapViewportRequest({
    headers: { cookie: "synaps_session=session-6" },
    body: viewportBody({ bbox: { west: 37.6, south: 55.7, east: 37.8, north: 55.8 } }),
    dependencies: { sessions, viewportSubscriptions, resolveCharacterId: () => "char-6", now }
  });
  assert.equal(newSubscription.status, 200);
  const events = backend.createInMemoryRealtimeEventStore([
    event({ eventId: "evt-cursor", topicKey: "character:char-6:self", payload: { character_id: "char-6", revision: 1 } }),
    mapEvent({ eventId: "evt-old-viewport", topicKey: oldSubscription.body.topic_key, markerId: "marker-old" }),
    mapEvent({ eventId: "evt-new-viewport", topicKey: newSubscription.body.topic_key, markerId: "marker-new" })
  ]);

  const result = backend.handleRealtimeSseRequest({
    headers: { cookie: "synaps_session=session-6" },
    query: { cursor: "evt-cursor" },
    dependencies: {
      sessions,
      events,
      resolveCharacterId: () => "char-6",
      authorizeTopic: backend.createRealtimeTopicAuthorizer({ viewportSubscriptions }),
      now
    }
  });

  assert.equal(result.status, 200);
  assert.deepEqual(result.events.map((sseEvent) => sseEvent.event_id), ["evt-new-viewport"]);
  assert.equal(result.body.includes("marker-old"), false);
  assert.equal(result.body.includes(oldSubscription.body.topic_key), false);
});

test("SSE denies cross-session viewport subscription_id hijack", () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-8a", telegramUserId: "tg-8a" }, { now, sessionId: "session-8a" });
  sessions.create({ accountId: "acc-8b", telegramUserId: "tg-8b" }, { now, sessionId: "session-8b" });
  const viewportSubscriptions = backend.createInMemoryRealtimeMapViewportSubscriptionStore();
  const victimSubscription = backend.handleRealtimeMapViewportRequest({
    headers: { cookie: "synaps_session=session-8a" },
    body: viewportBody(),
    dependencies: { sessions, viewportSubscriptions, resolveCharacterId: () => "char-8a", now }
  });
  assert.equal(victimSubscription.status, 200);

  const attackerClaim = backend.handleRealtimeMapViewportRequest({
    headers: { cookie: "synaps_session=session-8b" },
    body: { ...viewportBody(), subscription_id: victimSubscription.body.subscription_id },
    dependencies: { sessions, viewportSubscriptions, resolveCharacterId: () => "char-8b", now }
  });
  assert.equal(attackerClaim.status, 200);
  assert.notEqual(attackerClaim.body.subscription_id, victimSubscription.body.subscription_id);

  const events = backend.createInMemoryRealtimeEventStore([
    mapEvent({ eventId: "evt-victim-viewport", topicKey: victimSubscription.body.topic_key, markerId: "marker-victim" })
  ]);
  const authorizeTopic = backend.createRealtimeTopicAuthorizer({ viewportSubscriptions });
  const victimResult = backend.handleRealtimeSseRequest({
    headers: { cookie: "synaps_session=session-8a" },
    dependencies: { sessions, events, resolveCharacterId: () => "char-8a", authorizeTopic, now }
  });
  const attackerResult = backend.handleRealtimeSseRequest({
    headers: { cookie: "synaps_session=session-8b" },
    dependencies: { sessions, events, resolveCharacterId: () => "char-8b", authorizeTopic, now }
  });

  assert.deepEqual(victimResult.events.map((sseEvent) => sseEvent.event_id), ["evt-victim-viewport"]);
  assert.deepEqual(attackerResult.events.map((sseEvent) => sseEvent.event_id), []);
  assert.equal(attackerResult.body.includes("marker-victim"), false);
  assert.equal(attackerResult.body.includes(victimSubscription.body.subscription_id), false);
});

test("RealtimePublisher adapts safe outbox drafts into authorized SSE delivery", () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-7", telegramUserId: "tg-7" }, { now, sessionId: "session-7" });
  const viewportSubscriptions = backend.createInMemoryRealtimeMapViewportSubscriptionStore([
    {
      subscriptionId: "vp_0123456789abcdef0123456789abcdef",
      sessionId: "session-7",
      characterId: "char-7",
      bbox: viewportBody().viewport.bbox,
      zoom: 14,
      updatedAt: now
    }
  ]);
  const events = backend.createInMemoryRealtimeEventStore();
  const publisher = backend.createRealtimePublisher({ events, now: () => now });
  const draft = backend.createMapMarkerUpdatedOutboxDraft({
    marker: {
      marker_id: "marker-published",
      character_id: "char-marker",
      display_location: { lat: 55.7512, lon: 37.6184 },
      display_precision_meters: 50,
      beam: { inner_point_color: "female" },
      status_preview: { text: "safe" },
      revision: "7"
    },
    viewportSubscriptionId: "vp_0123456789abcdef0123456789abcdef",
    occurredAt: now
  });

  const published = publisher.publish({
    draft,
    contract: backend.mapMarkerUpdatedPayloadContract,
    eventId: "evt-published",
    occurredAt: now,
    revision: 7
  });
  const result = backend.handleRealtimeSseRequest({
    headers: { cookie: "synaps_session=session-7" },
    dependencies: {
      sessions,
      events,
      resolveCharacterId: () => "char-7",
      authorizeTopic: backend.createRealtimeTopicAuthorizer({ viewportSubscriptions }),
      now
    }
  });

  assert.equal(published.topicKey, "map:viewport:vp_0123456789abcdef0123456789abcdef");
  assert.equal(result.status, 200);
  assert.deepEqual(result.events.map((sseEvent) => sseEvent.event_id), ["evt-published"]);
  assert.equal(result.body.includes("marker-published"), true);
});

test("frontend realtime helpers use cookie credentials and preserve reconnect cursor", () => {
  const request = frontend.buildRealtimeMapViewportRequest({
    bbox: { west: 37.5, south: 55.7, east: 37.7, north: 55.8 },
    zoom: 13
  });

  assert.equal(request.url, "/api/v1/realtime/map-viewport");
  assert.equal(request.init.credentials, "include");
  assert.deepEqual(JSON.parse(request.init.body), viewportBody({
    bbox: { west: 37.5, south: 55.7, east: 37.7, north: 55.8 },
    zoom: 13
  }));
  assert.equal(frontend.nextRealtimeCursor("evt-1", "evt-2"), "evt-2");
  assert.equal(frontend.nextRealtimeCursor("evt-2", null), "evt-2");
});

function event(overrides = {}) {
  const payload = overrides.payload ?? { character_id: "char-default", revision: 1 };
  return {
    eventId: overrides.eventId ?? "evt-default",
    eventType: overrides.eventType ?? "character.status_updated",
    eventGroup: overrides.eventGroup ?? "character.*",
    topicKey: overrides.topicKey ?? "character:char-default:self",
    payload,
    occurredAt: overrides.occurredAt ?? new Date("2026-04-29T08:00:00.000Z"),
    revision: overrides.revision,
    allowedPayloadFields: overrides.allowedPayloadFields ?? ["character_id", "revision", "chat_id", "message_id"],
    forbiddenPayloadFieldNames: overrides.forbiddenPayloadFieldNames ?? []
  };
}

function mapEvent(overrides = {}) {
  return event({
    eventType: "map.marker_updated",
    eventGroup: "map.*",
    topicKey: overrides.topicKey,
    eventId: overrides.eventId,
    payload: {
      marker_id: overrides.markerId ?? "marker-default",
      character_id: "char-marker",
      display_location: { lat: 55.7512, lon: 37.6184 },
      display_precision_meters: 50,
      beam: { inner_point_color: "female" },
      status_preview: { text: "safe" },
      visibility_state: "visible",
      revision: "1",
      occurred_at: "2026-04-29T08:00:00.000Z"
    },
    allowedPayloadFields: [
      "marker_id",
      "character_id",
      "display_location",
      "display_precision_meters",
      "beam",
      "status_preview",
      "visibility_state",
      "revision",
      "occurred_at"
    ]
  });
}

function viewportBody(overrides = {}) {
  return {
    viewport: {
      bbox: overrides.bbox ?? { west: 37.5, south: 55.7, east: 37.7, north: 55.8 },
      zoom: overrides.zoom ?? 14
    }
  };
}
