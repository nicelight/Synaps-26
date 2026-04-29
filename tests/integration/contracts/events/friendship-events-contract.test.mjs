import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("friendship requested payload follows EventPayloadSpec and excludes location proof fields", () => {
  const payload = {
    request_id: "request-1",
    friendship_id: null,
    involved_character_ids: ["char-a", "char-b"],
    state: "waiting_counterpart",
    action_required: true,
    action_required_by_character_id: "char-b",
    revision: "1",
    occurred_at: "2026-04-28T16:00:00.000Z"
  };

  assert.doesNotThrow(() => backend.assertFriendshipPayload({ eventType: "friendship.requested", payload }));
  assert.throws(
    () => backend.assertFriendshipPayload({ eventType: "friendship.requested", payload: { ...payload, verified_location: { latitude: 55, longitude: 37 } } }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );
  assert.throws(
    () => backend.assertFriendshipPayload({ eventType: "friendship.requested", payload: { ...payload, location_proof: { source: "gps" } } }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );
});

test("friendship topic authorization allows only involved characters", () => {
  assert.equal(backend.canReceiveFriendshipTopic("character:char-b:self", {
    subscriberCharacterId: "char-b",
    involvedCharacterIds: ["char-a", "char-b"],
    friendshipIds: []
  }), true);
  assert.equal(backend.canReceiveFriendshipTopic("character:char-b:self", {
    subscriberCharacterId: "char-c",
    involvedCharacterIds: ["char-a", "char-b"],
    friendshipIds: []
  }), false);
  assert.equal(backend.canReceiveFriendshipTopic("friendship:friendship-1", {
    subscriberCharacterId: "char-a",
    involvedCharacterIds: ["char-a", "char-b"],
    friendshipIds: ["friendship-1"]
  }), true);
  assert.equal(backend.canReceiveFriendshipTopic("friendship:friendship-1", {
    subscriberCharacterId: "char-c",
    involvedCharacterIds: ["char-a", "char-b"],
    friendshipIds: ["friendship-1"]
  }), false);
});
