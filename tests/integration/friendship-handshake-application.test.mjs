import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

function publicMessages(chatId, authorCharacterId, count) {
  return Array.from({ length: count }, (_, index) => ({
    sourceSlice: "glade-chat",
    conversationKind: "public_glade",
    chatId,
    messageId: `${authorCharacterId}-${index + 1}`,
    authorCharacterId,
    occurredAt: new Date("2026-04-28T16:00:00.000Z")
  }));
}

function progress() {
  return backend.evaluateFriendshipProgress({
    firstCharacterId: "char-a",
    secondCharacterId: "char-b",
    messages: [
      ...publicMessages("glade-1", "char-a", 10),
      ...publicMessages("glade-1", "char-b", 10)
    ]
  });
}

function evidence(latitude, longitude, capturedAt) {
  return {
    evidenceKind: "verified_location",
    locationState: "clean",
    canAuthorizeExactActions: true,
    point: { latitude, longitude },
    capturedAt,
    accuracyMeters: 3
  };
}

test("friendship handshake command is idempotent by actor operation_id", () => {
  const now = new Date("2026-04-28T16:00:00.000Z");
  const store = backend.createInMemoryFriendshipHandshakeIdempotencyStore();
  const command = {
    operation_id: "op-1",
    request_id: "request-1",
    actorCharacterId: "char-a",
    counterpartCharacterId: "char-b",
    progress: progress(),
    evidence: evidence(55, 37, now),
    now,
    idempotencyStore: store
  };

  const first = backend.confirmFriendshipHandshakeCommand(command);
  const replay = backend.confirmFriendshipHandshakeCommand({
    ...command,
    existingRequest: first.decision.request
  });

  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(replay.decision.request.requestId, first.decision.request.requestId);
  assert.equal(replay.outboxEventDraft.eventType, "friendship.requested");
  assert.equal(replay.outboxEventDraft.topicKey, "character:char-b:self");
});

test("friendship handshake command replays retry after request creation with stable client intent", () => {
  const now = new Date("2026-04-28T16:00:00.000Z");
  const store = backend.createInMemoryFriendshipHandshakeIdempotencyStore();
  const clientCommand = {
    operation_id: "op-retry-after-create",
    request_id: "request-1",
    actorCharacterId: "char-a",
    counterpartCharacterId: "char-b",
    progress: progress(),
    evidence: evidence(55, 37, now),
    now,
    idempotencyStore: store
  };

  const first = backend.confirmFriendshipHandshakeCommand(clientCommand);
  const replay = backend.confirmFriendshipHandshakeCommand({
    ...clientCommand,
    existingRequest: first.decision.request
  });

  assert.equal(replay.idempotency.replayed, true);
  assert.equal(replay.idempotency.requestHash, first.idempotency.requestHash);
  assert.equal(replay.decision.request.requestId, "request-1");
  assert.equal(replay.decision.state, "waiting_counterpart");
});

test("friendship handshake command rejects different payload after request creation", () => {
  const now = new Date("2026-04-28T16:00:00.000Z");
  const store = backend.createInMemoryFriendshipHandshakeIdempotencyStore();

  const first = backend.confirmFriendshipHandshakeCommand({
    operation_id: "op-1",
    request_id: "request-1",
    actorCharacterId: "char-a",
    counterpartCharacterId: "char-b",
    progress: progress(),
    evidence: evidence(55, 37, now),
    now,
    idempotencyStore: store
  });

  assert.throws(
    () => backend.confirmFriendshipHandshakeCommand({
      operation_id: "op-1",
      request_id: "request-1",
      actorCharacterId: "char-a",
      counterpartCharacterId: "char-b",
      progress: progress(),
      existingRequest: first.decision.request,
      evidence: evidence(55.00003, 37, now),
      now,
      idempotencyStore: store
    }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("second idempotent confirmation establishes friendship and emits safe established event draft", () => {
  const firstNow = new Date("2026-04-28T16:00:00.000Z");
  const secondNow = new Date("2026-04-28T16:00:04.000Z");
  const first = backend.confirmFriendshipHandshakeCommand({
    operation_id: "op-a",
    request_id: "request-1",
    actorCharacterId: "char-a",
    counterpartCharacterId: "char-b",
    progress: progress(),
    evidence: evidence(55, 37, firstNow),
    now: firstNow
  });

  const second = backend.confirmFriendshipHandshakeCommand({
    operation_id: "op-b",
    request_id: "request-1",
    actorCharacterId: "char-b",
    counterpartCharacterId: "char-a",
    progress: progress(),
    existingRequest: first.decision.request,
    evidence: evidence(55.00003, 37, secondNow),
    now: secondNow,
    friendshipId: "friendship-1"
  });

  assert.equal(second.decision.friendshipEstablished, true);
  assert.equal(second.outboxEventDraft.eventType, "friendship.established");
  assert.equal(second.outboxEventDraft.topicKey, "friendship:friendship-1");
  assert.deepEqual(Object.keys(second.outboxEventDraft.payload).sort(), [
    "action_required",
    "action_required_by_character_id",
    "friendship_id",
    "involved_character_ids",
    "occurred_at",
    "request_id",
    "revision",
    "state"
  ].sort());
  assert.equal(JSON.stringify(second.outboxEventDraft.payload).includes("latitude"), false);
  assert.equal(JSON.stringify(second.outboxEventDraft.payload).includes("verified_location"), false);
});
