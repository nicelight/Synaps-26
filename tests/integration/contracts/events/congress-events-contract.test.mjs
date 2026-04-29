import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const occurredAt = new Date("2026-04-29T11:00:00.000Z");

test("congress.message_sent outbox draft uses only approved safe payload fields", () => {
  const draft = backend.createCongressMessageSentOutboxDraft({
    message: {
      familyId: "family-1",
      chatId: "congress-1",
      messageId: "msg-1",
      authorCharacterId: "char-1",
      messageType: "text",
      body: "hello congress",
      createdAt: occurredAt
    },
    authorPublic: { nickname: "Ada" },
    revision: "7",
    occurredAt
  });

  assert.equal(draft.eventType, "congress.message_sent");
  assert.equal(draft.owningSlice, "congress-chat");
  assert.equal(draft.eventGroup, "congress.*");
  assert.equal(draft.topicKey, "family:family-1:congress");
  assert.equal(draft.producerSource, "congress-chat.application");
});

test("congress.message_sent contract rejects location, auth and expired media leakage", () => {
  const payload = {
    family_id: "family-1",
    chat_id: "congress-1",
    message_id: "msg-1",
    message_type: "text",
    body: "hello",
    preview: "hello",
    author_character_id: "char-1",
    author_public: { nickname: "Ada" },
    revision: "7",
    occurred_at: occurredAt.toISOString()
  };

  assert.throws(() => backend.assertCongressMessageSentPayload({ ...payload, verified_location: { lat: 1, lon: 2 } }), { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" });
  assert.throws(() => backend.assertCongressMessageSentPayload({ ...payload, author_public: { nickname: "Ada", initData: "secret" } }), { code: "OUTBOX_PAYLOAD_FORBIDDEN_FIELD" });
  assert.throws(() => backend.assertCongressMessageSentPayload({ ...payload, media_url: "https://example.invalid/expired" }), { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" });
});

test("congress topic authorization requires active elder family scope", () => {
  assert.equal(backend.canReceiveCongressTopic("family:family-1:congress", {
    subscriberCharacterId: "char-1",
    activeElderFamilyIds: ["family-1"]
  }), true);
  assert.equal(backend.canReceiveCongressTopic("family:family-1:congress", {
    subscriberCharacterId: "char-2",
    activeElderFamilyIds: []
  }), false);
  assert.equal(backend.canReceiveCongressTopic("family:55.7,37.6:congress", {
    subscriberCharacterId: "char-1",
    activeElderFamilyIds: ["55.7,37.6"]
  }), false);
  assert.equal(backend.canReceiveCongressTopic("family:family-1:congress", {
    subscriberCharacterId: null,
    activeElderFamilyIds: ["family-1"]
  }), false);
});
