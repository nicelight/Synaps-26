import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const occurredAt = new Date("2026-04-28T12:00:00.000Z");

test("district_chat.message_sent outbox draft uses only approved safe payload fields", () => {
  const draft = backend.createDistrictMessageSentOutboxDraft({
    message: {
      districtId: "district-1",
      chatId: "chat-1",
      messageId: "msg-1",
      authorCharacterId: "char-1",
      messageType: "text",
      body: "hello district",
      createdAt: occurredAt
    },
    authorPublic: { nickname: "Ada" },
    revision: "7",
    occurredAt
  });

  assert.equal(draft.eventType, "district_chat.message_sent");
  assert.equal(draft.owningSlice, "district-chat");
  assert.equal(draft.eventGroup, "district_chat.*");
  assert.equal(draft.topicKey, "district:district-1");
  assert.equal(draft.producerSource, "district-chat.application");
  assert.deepEqual(Object.keys(draft.payload).sort(), [
    "author_character_id",
    "author_public",
    "body",
    "chat_id",
    "district_id",
    "message_id",
    "message_type",
    "occurred_at",
    "preview",
    "revision"
  ].sort());
});

test("district_chat.message_sent contract rejects location proof and auth leakage", () => {
  assert.throws(
    () => backend.assertDistrictChatMessageSentPayload({
      district_id: "district-1",
      chat_id: "chat-1",
      message_id: "msg-1",
      message_type: "text",
      body: "hello",
      preview: "hello",
      author_character_id: "char-1",
      author_public: { nickname: "Ada" },
      revision: "7",
      occurred_at: occurredAt.toISOString(),
      location_proof: { source: "verified_location" }
    }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );

  assert.throws(
    () => backend.assertDistrictChatMessageSentPayload({
      district_id: "district-1",
      chat_id: "chat-1",
      message_id: "msg-1",
      message_type: "text",
      body: "hello",
      preview: "hello",
      author_character_id: "char-1",
      author_public: { nickname: "Ada", accessToken: "secret" },
      revision: "7",
      occurred_at: occurredAt.toISOString()
    }),
    { code: "OUTBOX_PAYLOAD_FORBIDDEN_FIELD" }
  );
});

test("district chat topic authorization requires readable district membership", () => {
  assert.equal(backend.canReceiveDistrictChatTopic("district:district-1", {
    subscriberCharacterId: "char-1",
    readableDistrictIds: ["district-1"]
  }), true);

  assert.equal(backend.canReceiveDistrictChatTopic("district:district-1", {
    subscriberCharacterId: "char-1",
    readableDistrictIds: []
  }), false);

  assert.equal(backend.canReceiveDistrictChatTopic("district:55.7,37.6", {
    subscriberCharacterId: "char-1",
    readableDistrictIds: ["55.7,37.6"]
  }), false);

  assert.equal(backend.canReceiveDistrictChatTopic("district:district-1", {
    subscriberCharacterId: null,
    readableDistrictIds: ["district-1"]
  }), false);
});
