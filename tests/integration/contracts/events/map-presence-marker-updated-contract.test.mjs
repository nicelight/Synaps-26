import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const marker = Object.freeze({
  marker_id: "marker-1",
  character_id: "char-2",
  display_location: {
    lat: 55.7512,
    lon: 37.6184
  },
  display_precision_meters: 50,
  beam: {
    inner_point_color: "female"
  },
  status_preview: {
    text: "coffee nearby"
  },
  revision: "42"
});

test("map.marker_updated outbox draft serializes only allowlisted safe marker fields", () => {
  const draft = backend.createMapMarkerUpdatedOutboxDraft({
    marker,
    viewportSubscriptionId: "viewport_123",
    occurredAt: new Date("2026-04-28T12:00:00.000Z")
  });

  assert.equal(draft.eventType, "map.marker_updated");
  assert.equal(draft.owningSlice, "map-presence");
  assert.equal(draft.eventGroup, "map.*");
  assert.equal(draft.topicKey, "map:viewport:viewport_123");
  assert.equal(draft.producerSource, "map-presence.application");
  assert.deepEqual(Object.keys(draft.payload).sort(), [
    "beam",
    "character_id",
    "display_location",
    "display_precision_meters",
    "marker_id",
    "occurred_at",
    "revision",
    "status_preview",
    "visibility_state"
  ].sort());
  assert.deepEqual(draft.payload.display_location, marker.display_location);
  assert.equal(draft.payload.visibility_state, "visible");
});

test("map.marker_updated contract rejects raw verified_location and report inputs", () => {
  assert.throws(
    () => backend.assertMapMarkerUpdatedPayload({
      marker_id: "marker-1",
      character_id: "char-2",
      display_location: { lat: 55.7512, lon: 37.6184 },
      display_precision_meters: 50,
      beam: { inner_point_color: "female" },
      status_preview: { text: null },
      visibility_state: "visible",
      revision: "42",
      occurred_at: "2026-04-28T12:00:00.000Z",
      verified_location: { lat: 55.751244, lon: 37.618423 }
    }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );

  assert.throws(
    () => backend.assertMapMarkerUpdatedPayload({
      marker_id: "marker-1",
      character_id: "char-2",
      display_location: { lat: 55.7512, lon: 37.6184 },
      display_precision_meters: 50,
      beam: { inner_point_color: "female" },
      status_preview: { text: null },
      visibility_state: "visible",
      revision: "42",
      occurred_at: "2026-04-28T12:00:00.000Z",
      report: { accuracy_meters: 8, source: "forced" }
    }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );
});

test("map.marker_updated contract rejects nested forbidden location fields", () => {
  assert.throws(
    () => backend.assertMapMarkerUpdatedPayload({
      marker_id: "marker-1",
      character_id: "char-2",
      display_location: {
        lat: 55.7512,
        lon: 37.6184,
        verifiedLocation: { lat: 55.751244, lon: 37.618423 }
      },
      display_precision_meters: 50,
      beam: { inner_point_color: "female" },
      status_preview: { text: null },
      visibility_state: "visible",
      revision: "42",
      occurred_at: "2026-04-28T12:00:00.000Z"
    }),
    { code: "OUTBOX_PAYLOAD_FORBIDDEN_FIELD" }
  );
});

test("map.marker_updated outbox draft rejects nested global forbidden auth fields", () => {
  assert.throws(
    () => backend.createMapMarkerUpdatedOutboxDraft({
      marker: {
        ...marker,
        status_preview: {
          text: "safe preview",
          initData: "RAW_TELEGRAM_INIT_DATA"
        }
      },
      viewportSubscriptionId: "viewport_123",
      occurredAt: new Date("2026-04-28T12:00:00.000Z")
    }),
    { code: "OUTBOX_PAYLOAD_FORBIDDEN_FIELD" }
  );

  assert.throws(
    () => backend.assertMapMarkerUpdatedPayload({
      marker_id: "marker-1",
      character_id: "char-2",
      display_location: { lat: 55.7512, lon: 37.6184 },
      display_precision_meters: 50,
      beam: { inner_point_color: "female" },
      status_preview: {
        text: "safe preview",
        links: [{ label: "open", accessToken: "secret-access-token" }]
      },
      visibility_state: "visible",
      revision: "42",
      occurred_at: "2026-04-28T12:00:00.000Z"
    }),
    { code: "OUTBOX_PAYLOAD_FORBIDDEN_FIELD" }
  );
});

test("map.marker_updated outbox draft preserves legitimate nested safe DTO fields", () => {
  const draft = backend.createMapMarkerUpdatedOutboxDraft({
    marker: {
      ...marker,
      display_location: { lat: 55.7512, lon: 37.6184 },
      beam: { inner_point_color: "female" },
      status_preview: { text: "safe preview" }
    },
    viewportSubscriptionId: "viewport_123",
    occurredAt: new Date("2026-04-28T12:00:00.000Z")
  });

  assert.deepEqual(draft.payload.display_location, { lat: 55.7512, lon: 37.6184 });
  assert.deepEqual(draft.payload.beam, { inner_point_color: "female" });
  assert.deepEqual(draft.payload.status_preview, { text: "safe preview" });
});

test("map.marker_updated topic authorization requires authenticated active viewport subscription", () => {
  assert.equal(backend.canReceiveMapMarkerUpdatedTopic("map:viewport:viewport_123", {
    subscriberCharacterId: "char-1",
    activeViewportSubscriptionIds: ["viewport_123"]
  }), true);

  assert.equal(backend.canReceiveMapMarkerUpdatedTopic("map:viewport:viewport_123", {
    subscriberCharacterId: null,
    activeViewportSubscriptionIds: ["viewport_123"]
  }), false);

  assert.equal(backend.canReceiveMapMarkerUpdatedTopic("map:viewport:viewport_123", {
    subscriberCharacterId: "char-1",
    activeViewportSubscriptionIds: ["other_viewport"]
  }), false);

  assert.equal(backend.canReceiveMapMarkerUpdatedTopic("map:character:char-2", {
    subscriberCharacterId: "char-1",
    activeViewportSubscriptionIds: ["viewport_123"]
  }), false);
});

test("map.marker_updated outbox draft rejects non-opaque viewport topic ids", () => {
  assert.throws(
    () => backend.createMapMarkerUpdatedOutboxDraft({
      marker,
      viewportSubscriptionId: "55.7512,37.6184",
      occurredAt: new Date("2026-04-28T12:00:00.000Z")
    }),
    { code: "MAP_VIEWPORT_SUBSCRIPTION_ID_INVALID" }
  );
});
