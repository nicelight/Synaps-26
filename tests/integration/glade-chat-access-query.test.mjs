import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const capturedAt = new Date("2026-04-28T10:00:00.000Z");

function evidence(latitude, longitude, evidenceKind = "verified") {
  return {
    evidenceKind,
    location: {
      point: { latitude, longitude },
      capturedAt,
      accuracyMeters: 10
    },
    locationState: "clean",
    canAuthorizeExactActions: true
  };
}

const chat = {
  chatId: "glade-1",
  participants: [
    backend.createGladeParticipant({ characterId: "leader", joinedOrder: 0, locationEvidence: evidence(55.751244, 37.618423) }),
    backend.createGladeParticipant({ characterId: "guard", joinedOrder: 1, locationEvidence: evidence(55.752244, 37.618423) })
  ]
};

const repository = {
  findGladeChatById: (chatId) => (chatId === chat.chatId ? chat : null)
};

test("query glade access allows a viewer in any participant glade", async () => {
  const result = await backend.queryGladeChatAccess({
    chatId: "glade-1",
    viewerCharacterId: "near-guard",
    viewerLocationEvidence: evidence(55.752244, 37.6189),
    repository
  });

  assert.equal(result.chatId, "glade-1");
  assert.equal(result.viewerCharacterId, "near-guard");
  assert.equal(result.decision.canRead, true);
  assert.equal(result.decision.matchedParticipantId, "guard");
});

test("query glade access denies display-location-only viewer evidence", async () => {
  const result = await backend.queryGladeChatAccess({
    chatId: "glade-1",
    viewerCharacterId: "display-reader",
    viewerLocationEvidence: evidence(55.751244, 37.618423, "display"),
    repository
  });

  assert.equal(result.decision.canRead, false);
  assert.equal(result.decision.reason, "invalid_location_evidence");
});

test("query glade access keeps retained participant access after leaving", async () => {
  const retainedChat = {
    chatId: "glade-retained",
    participants: [
      backend.createGladeParticipant({ characterId: "leader", joinedOrder: 0, locationEvidence: evidence(55.751244, 37.618423) }),
      backend.createGladeParticipant({ characterId: "left-participant", joinedOrder: 1, state: "left", retainedAccess: true })
    ]
  };
  const retainedRepository = { findGladeChatById: () => retainedChat };

  const result = await backend.queryGladeChatAccess({
    chatId: "glade-retained",
    viewerCharacterId: "left-participant",
    repository: retainedRepository
  });

  assert.equal(result.decision.canRead, true);
  assert.equal(result.decision.reason, "participant_retained_access");
});

test("query glade access reports missing chat as stable application error", async () => {
  await assert.rejects(
    () => backend.queryGladeChatAccess({
      chatId: "missing",
      viewerCharacterId: "reader",
      viewerLocationEvidence: evidence(55.751244, 37.618423),
      repository
    }),
    { code: "GLADE_CHAT_NOT_FOUND" }
  );
});

test("send glade message joins first sender, activates chat and replays same operation id", () => {
  const store = backend.createInMemoryGladeMessageIdempotencyStore();
  const command = {
    actor: { characterId: "char-1" },
    chatId: "glade-1",
    participants: [],
    state: "draft",
    request: {
      operation_id: "op-1",
      message_id: "msg-1",
      message_type: "text",
      body: "hello glade"
    },
    occurredAt: capturedAt,
    idempotencyStore: store
  };

  const first = backend.sendGladeMessage(command);
  const replay = backend.sendGladeMessage(command);

  assert.equal(first.state, "active");
  assert.equal(first.senderJoined, true);
  assert.equal(first.participants[0].characterId, "char-1");
  assert.equal(first.outboxEventDraft.eventType, "glade_chat.message_sent");
  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(replay.message.messageId, "msg-1");
});

test("send glade message rejects operation id reuse with different payload", () => {
  const store = backend.createInMemoryGladeMessageIdempotencyStore();
  backend.sendGladeMessage({
    actor: { characterId: "char-1" },
    chatId: "glade-1",
    participants: [],
    request: {
      operation_id: "op-1",
      message_id: "msg-1",
      message_type: "text",
      body: "hello glade"
    },
    occurredAt: capturedAt,
    idempotencyStore: store
  });

  assert.throws(
    () => backend.sendGladeMessage({
      actor: { characterId: "char-1" },
      chatId: "glade-1",
      participants: [],
      request: {
        operation_id: "op-1",
        message_id: "msg-2",
        message_type: "text",
        body: "changed"
      },
      occurredAt: capturedAt,
      idempotencyStore: store
    }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});
