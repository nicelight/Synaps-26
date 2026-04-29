import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const status = Object.freeze({
  type: "preset",
  topic_id: backend.mvpStatusPresets[0].topicId,
  preset_id: backend.mvpStatusPresets[0].id,
  text: backend.mvpStatusPresets[0].text,
  is_custom: false
});

test("character.status_updated outbox draft serializes only allowlisted status fields", () => {
  const draft = backend.createCharacterStatusUpdatedOutboxDraft({
    characterId: "char-1",
    status,
    revision: "42",
    occurredAt: new Date("2026-04-28T12:00:00.000Z")
  });

  assert.equal(draft.eventType, "character.status_updated");
  assert.equal(draft.owningSlice, "status-selection");
  assert.equal(draft.eventGroup, "character.*");
  assert.equal(draft.topicKey, "character:char-1:public");
  assert.equal(draft.producerSource, "status-selection.application");
  assert.deepEqual(Object.keys(draft.payload).sort(), [
    "character_id",
    "occurred_at",
    "revision",
    "status"
  ]);
});

test("character.status_updated contract rejects sensitive and unknown fields", () => {
  assert.throws(
    () => backend.assertCharacterStatusUpdatedPayload({
      character_id: "char-1",
      status,
      revision: "42",
      occurred_at: "2026-04-28T12:00:00.000Z",
      account_id: "account-1"
    }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );

  assert.throws(
    () => backend.assertCharacterStatusUpdatedPayload({
      character_id: "char-1",
      status: { ...status, verified_location: { lat: 55.7, lon: 37.6 } },
      revision: "42",
      occurred_at: "2026-04-28T12:00:00.000Z"
    }),
    { code: "OUTBOX_PAYLOAD_FORBIDDEN_FIELD" }
  );
});

test("character.status_updated topic authorization requires self or visible public status", () => {
  assert.equal(backend.canReceiveCharacterStatusUpdatedTopic("character:char-1:public", {
    subscriberCharacterId: "viewer-1",
    visibleCharacterIds: ["char-1"]
  }), true);

  assert.equal(backend.canReceiveCharacterStatusUpdatedTopic("character:char-1:public", {
    subscriberCharacterId: "viewer-1",
    visibleCharacterIds: []
  }), false);

  assert.equal(backend.canReceiveCharacterStatusUpdatedTopic("character:char-1:self", {
    subscriberCharacterId: "char-1",
    visibleCharacterIds: []
  }), true);

  assert.equal(backend.canReceiveCharacterStatusUpdatedTopic("character:char-1:self", {
    subscriberCharacterId: "viewer-1",
    visibleCharacterIds: ["char-1"]
  }), false);
});

test("character.status_updated outbox draft rejects non-opaque character topic ids", () => {
  assert.throws(
    () => backend.createCharacterStatusUpdatedOutboxDraft({
      characterId: "char:1",
      status,
      revision: "42",
      occurredAt: new Date("2026-04-28T12:00:00.000Z")
    }),
    { code: "CHARACTER_STATUS_TOPIC_ID_INVALID" }
  );
});
