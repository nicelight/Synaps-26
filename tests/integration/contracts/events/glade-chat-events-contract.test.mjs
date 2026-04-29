import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const occurredAt = new Date("2026-04-28T12:00:00.000Z");

test("glade_chat.message_sent outbox draft serializes only allowlisted safe message fields", () => {
  const message = backend.createGladeChatMessage({
    chatId: "glade-1",
    messageId: "msg-1",
    authorCharacterId: "char-1",
    messageType: "text",
    body: "hello nearby",
    createdAt: occurredAt
  });

  const draft = backend.createGladeMessageSentOutboxDraft({
    message,
    participantCharacterIds: ["char-1"],
    revision: "7",
    occurredAt
  });

  assert.equal(draft.eventType, "glade_chat.message_sent");
  assert.equal(draft.owningSlice, "glade-chat");
  assert.equal(draft.eventGroup, "glade_chat.*");
  assert.equal(draft.topicKey, "glade:glade-1");
  assert.equal(draft.producerSource, "glade-chat.application");
  assert.deepEqual(Object.keys(draft.payload).sort(), [
    "author_character_id",
    "body",
    "chat_id",
    "media",
    "message_id",
    "message_type",
    "occurred_at",
    "participant_character_ids",
    "preview",
    "revision"
  ].sort());
  assert.equal(draft.payload.body, "hello nearby");
});

test("glade_chat.message_sent media payload contains TTL metadata but no media URL", () => {
  const message = backend.createGladeChatMessage({
    chatId: "glade-1",
    messageId: "msg-media",
    authorCharacterId: "char-1",
    messageType: "media",
    media: { mediaId: "media-1", mediaType: "image" },
    createdAt: occurredAt
  });

  const draft = backend.createGladeMessageSentOutboxDraft({
    message,
    participantCharacterIds: ["char-1"],
    revision: "8",
    occurredAt
  });

  assert.deepEqual(draft.payload.media, {
    media_id: "media-1",
    media_type: "image",
    expires_at: new Date(occurredAt.getTime() + 5 * 60 * 1000).toISOString(),
    ttl_milliseconds: backend.gladeMediaTtlMilliseconds
  });
  assert.equal("media_url" in draft.payload.media, false);
});

test("glade_chat.message_sent contract rejects forbidden location and auth fields", () => {
  assert.throws(
    () => backend.assertGladeChatMessageSentPayload({
      chat_id: "glade-1",
      message_id: "msg-1",
      author_character_id: "char-1",
      message_type: "text",
      body: "hello",
      preview: "hello",
      media: null,
      revision: "7",
      occurred_at: occurredAt.toISOString(),
      verified_location: { lat: 55.751244, lon: 37.618423 }
    }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );

  assert.throws(
    () => backend.assertGladeChatMessageSentPayload({
      chat_id: "glade-1",
      message_id: "msg-1",
      author_character_id: "char-1",
      message_type: "text",
      body: "hello",
      preview: "hello",
      media: { media_id: "media-1", accessToken: "secret" },
      revision: "7",
      occurred_at: occurredAt.toISOString()
    }),
    { code: "OUTBOX_PAYLOAD_FORBIDDEN_FIELD" }
  );
});

test("glade_chat normal topic authorization allows participants and visible glades only", () => {
  assert.equal(backend.canReceiveGladeChatTopic("glade:glade-1", {
    subscriberCharacterId: "char-1",
    participantCharacterIds: ["char-1"],
    visibleGladeChatIds: []
  }), true);

  assert.equal(backend.canReceiveGladeChatTopic("glade:glade-1", {
    subscriberCharacterId: "nearby-reader",
    participantCharacterIds: ["char-1"],
    visibleGladeChatIds: ["glade-1"]
  }), true);

  assert.equal(backend.canReceiveGladeChatTopic("glade:glade-1", {
    subscriberCharacterId: "moderator",
    participantCharacterIds: [],
    visibleGladeChatIds: [],
    caseGrantedGladeChatIds: ["glade-1"]
  }), false);

  assert.equal(backend.canReceiveGladeChatTopic("glade:glade-1", {
    subscriberCharacterId: "far-reader",
    participantCharacterIds: ["char-1"],
    visibleGladeChatIds: []
  }), false);

  assert.equal(backend.canReceiveGladeChatTopic("glade:55.7,37.6", {
    subscriberCharacterId: "char-1",
    participantCharacterIds: ["char-1"],
    visibleGladeChatIds: ["55.7,37.6"]
  }), false);
});

test("glade_chat case topic authorization requires case grant evidence and bounded scope", () => {
  const expiresAt = new Date("2026-04-28T13:00:00.000Z");
  const caseTopic = backend.gladeCaseTopicKey({
    caseId: "case-1",
    grantId: "grant-1",
    actorRole: "moderator",
    scope: "report_context",
    grantExpiresAt: expiresAt
  });

  assert.equal(caseTopic, "admin:case:case-1:grant:grant-1:role:moderator:scope:report_context:expires:1777381200000");
  assert.equal(backend.gladeChatCaseTopicPattern.test(caseTopic), true);

  assert.equal(backend.canReceiveGladeChatCaseTopic(caseTopic, "glade-1", {
    subscriberCharacterId: "moderator-character",
    actorRole: "moderator",
    caseId: "case-1",
    grantId: "grant-1",
    grantedGladeChatIds: ["glade-1"],
    scope: "report_context",
    grantExpiresAt: expiresAt,
    now: occurredAt
  }), true);

  assert.equal(backend.canReceiveGladeChatCaseTopic("admin:case:case-1", "glade-1", {
    subscriberCharacterId: "moderator-character",
    actorRole: "moderator",
    caseId: "case-1",
    grantId: "grant-1",
    grantedGladeChatIds: ["glade-1"],
    scope: "report_context",
    grantExpiresAt: expiresAt,
    now: occurredAt
  }), false);

  assert.equal(backend.canReceiveGladeChatCaseTopic(caseTopic, "glade-2", {
    subscriberCharacterId: "moderator-character",
    actorRole: "moderator",
    caseId: "case-1",
    grantId: "grant-1",
    grantedGladeChatIds: ["glade-1"],
    scope: "report_context",
    grantExpiresAt: expiresAt,
    now: occurredAt
  }), false);

  assert.equal(backend.canReceiveGladeChatCaseTopic(caseTopic, "glade-1", {
    subscriberCharacterId: "moderator-character",
    actorRole: "admin",
    caseId: "case-1",
    grantId: "grant-1",
    grantedGladeChatIds: ["glade-1"],
    scope: "report_context",
    grantExpiresAt: expiresAt,
    now: occurredAt
  }), false);

  assert.equal(backend.canReceiveGladeChatCaseTopic(caseTopic, "glade-1", {
    subscriberCharacterId: "moderator-character",
    actorRole: "moderator",
    caseId: "case-1",
    grantId: "grant-1",
    grantedGladeChatIds: ["glade-1"],
    scope: "report_context",
    grantExpiresAt: expiresAt,
    now: expiresAt
  }), false);
});

test("glade lifecycle and pinned outbox drafts use safe glade_chat event contracts", () => {
  const prompt = backend.createGladeLifecycleOutboxDraft({
    eventType: "glade_chat.close_prompt_started",
    chatId: "glade-1",
    state: "close_prompt",
    revision: "9",
    occurredAt
  });
  const closed = backend.createGladeLifecycleOutboxDraft({
    eventType: "glade_chat.closed",
    chatId: "glade-1",
    state: "ended",
    revision: "10",
    occurredAt
  });
  const pinned = backend.createGladePinnedOutboxDraft({
    chatId: "glade-1",
    messageId: "msg-1",
    authorCharacterId: "char-1",
    revision: "11",
    occurredAt
  });

  assert.equal(prompt.payload.state, "close_prompt");
  assert.equal(closed.payload.state, "ended");
  assert.equal(pinned.eventType, "glade_chat.pinned");
  assert.equal(pinned.payload.message_id, "msg-1");
});
