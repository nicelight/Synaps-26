import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const now = new Date("2026-04-28T12:00:00.000Z");

const district = {
  districtId: "district-1",
  chatId: "district-chat-1",
  state: "active",
  geometry: {
    shapeType: "polygon",
    coordinates: [[
      [37.6, 55.7],
      [37.7, 55.7],
      [37.7, 55.8],
      [37.6, 55.8],
      [37.6, 55.7]
    ]]
  },
  revision: 4n
};

function verified(latitude, longitude, accuracyMeters = 10) {
  return {
    characterId: "char-1",
    locationState: "clean",
    verifiedLocation: {
      point: { latitude, longitude },
      capturedAt: now,
      accuracyMeters
    },
    canAuthorizeExactActions: true
  };
}

function request(operationId = "op-1", messageId = "msg-1", body = "hello district") {
  return {
    operation_id: operationId,
    message_id: messageId,
    message_type: "text",
    body
  };
}

test("district message send requires verified location inside district and creates safe outbox draft", () => {
  const result = backend.sendDistrictMessage({
    actor: verified(55.75, 37.65),
    district,
    request: request(),
    occurredAt: now,
    authorPublic: { nickname: "Ada" }
  });

  assert.equal(result.districtId, "district-1");
  assert.equal(result.chatId, "district-chat-1");
  assert.equal(result.revision, "5");
  assert.equal(result.idempotency.replayed, false);
  assert.equal(result.outboxEventDraft.eventType, "district_chat.message_sent");
  assert.equal(result.outboxEventDraft.topicKey, "district:district-1");
  assert.deepEqual(result.outboxEventDraft.payload.author_public, { nickname: "Ada" });
  assert.equal("verified_location" in result.outboxEventDraft.payload, false);
});

test("district write ignores display location and requires clean exact-action evidence", () => {
  assert.throws(
    () => backend.sendDistrictMessage({
      actor: {
        characterId: "char-1",
        displayLocation: verified(55.75, 37.65).verifiedLocation
      },
      district,
      request: request(),
      occurredAt: now
    }),
    { code: "DISTRICT_WRITE_FORBIDDEN" }
  );

  assert.throws(
    () => backend.sendDistrictMessage({
      actor: { ...verified(55.75, 37.65), canAuthorizeExactActions: false },
      district,
      request: request(),
      occurredAt: now
    }),
    { code: "DISTRICT_WRITE_FORBIDDEN" }
  );
});

test("district write denies stale, suspicious and outside verified locations with stable codes", () => {
  assert.throws(
    () => backend.sendDistrictMessage({
      actor: { ...verified(55.75, 37.65), locationState: "stale" },
      district,
      request: request(),
      occurredAt: now
    }),
    { code: "LOCATION_STALE" }
  );

  assert.throws(
    () => backend.sendDistrictMessage({
      actor: { ...verified(55.75, 37.65), locationState: "suspicious" },
      district,
      request: request(),
      occurredAt: now
    }),
    { code: "LOCATION_SUSPICIOUS" }
  );

  assert.throws(
    () => backend.sendDistrictMessage({
      actor: verified(55.81, 37.65),
      district,
      request: request(),
      occurredAt: now
    }),
    { code: "LOCATION_NOT_IN_DISTRICT" }
  );
});

test("district boundary accuracy blocks imprecise near-boundary writes", () => {
  assert.throws(
    () => backend.sendDistrictMessage({
      actor: verified(55.70001, 37.65, 10),
      district,
      request: request(),
      occurredAt: now
    }),
    { code: "LOCATION_ACCURACY_LOW" }
  );

  assert.doesNotThrow(() => backend.assertCanWriteDistrictChat(verified(55.7005, 37.65, 5), district));
});

test("leaving district removes district write permission", () => {
  assert.doesNotThrow(() => backend.assertCanWriteDistrictChat(verified(55.75, 37.65), district));
  assert.throws(
    () => backend.assertCanWriteDistrictChat(verified(55.81, 37.65), district),
    { code: "LOCATION_NOT_IN_DISTRICT" }
  );
});

test("district message send is idempotent by actor, operation type and operation_id", () => {
  const idempotencyStore = backend.createInMemoryDistrictMessageIdempotencyStore();
  const first = backend.sendDistrictMessage({
    actor: verified(55.75, 37.65),
    district,
    request: request("op-idem", "msg-idem"),
    occurredAt: now,
    idempotencyStore
  });
  const replay = backend.sendDistrictMessage({
    actor: verified(55.75, 37.65),
    district,
    request: request("op-idem", "msg-idem"),
    occurredAt: new Date(now.getTime() + 1000),
    idempotencyStore
  });

  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(replay.message.messageId, "msg-idem");
  assert.throws(
    () => backend.sendDistrictMessage({
      actor: verified(55.75, 37.65),
      district,
      request: request("op-idem", "different-msg"),
      occurredAt: now,
      idempotencyStore
    }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("district message replay succeeds after actor leaves district", () => {
  const idempotencyStore = backend.createInMemoryDistrictMessageIdempotencyStore();
  const first = backend.sendDistrictMessage({
    actor: verified(55.75, 37.65),
    district,
    request: request("op-left-replay", "msg-left-replay"),
    occurredAt: now,
    idempotencyStore
  });

  const replay = backend.sendDistrictMessage({
    actor: verified(55.81, 37.65),
    district,
    request: request("op-left-replay", "msg-left-replay"),
    occurredAt: new Date(now.getTime() + 1000),
    idempotencyStore
  });

  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(replay.message.messageId, first.message.messageId);
  assert.equal(replay.message.createdAt.toISOString(), first.message.createdAt.toISOString());
  assert.equal(replay.idempotency.requestHash, first.idempotency.requestHash);
});

test("district message idempotency mismatch wins after actor leaves district", () => {
  const idempotencyStore = backend.createInMemoryDistrictMessageIdempotencyStore();
  backend.sendDistrictMessage({
    actor: verified(55.75, 37.65),
    district,
    request: request("op-left-mismatch", "msg-left-mismatch"),
    occurredAt: now,
    idempotencyStore
  });

  assert.throws(
    () => backend.sendDistrictMessage({
      actor: verified(55.81, 37.65),
      district,
      request: request("op-left-mismatch", "different-left-mismatch"),
      occurredAt: new Date(now.getTime() + 1000),
      idempotencyStore
    }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("district message presentation returns API error envelope and stable statuses", async () => {
  const forbidden = await backend.handleSendDistrictMessageRequest({
    actor: verified(55.81, 37.65),
    params: { district_id: "district-1" },
    body: request(),
    findDistrictChat: () => district,
    now,
    traceId: "trace-1"
  });

  assert.equal(forbidden.status, 403);
  assert.deepEqual(forbidden.body, {
    error: {
      code: "LOCATION_NOT_IN_DISTRICT",
      message: "Verified location is outside this district.",
      details: {}
    },
    trace_id: "trace-1"
  });

  const notFound = await backend.handleSendDistrictMessageRequest({
    actor: verified(55.75, 37.65),
    params: { district_id: "missing" },
    body: request(),
    findDistrictChat: () => null,
    now
  });
  assert.equal(notFound.status, 404);
  assert.equal(notFound.body.error.code, "DISTRICT_NOT_FOUND");
});

test("district message presentation returns common chat message response shape", async () => {
  const result = await backend.handleSendDistrictMessageRequest({
    actor: verified(55.75, 37.65),
    params: { district_id: "district-1" },
    body: request("op-response", "msg-response", "hello dto"),
    findDistrictChat: () => district,
    now,
    authorPublic: { nickname: "Ada" }
  });

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, {
    id: "msg-response",
    chat_type: "district",
    chat_id: "district-chat-1",
    author_character_id: "char-1",
    author: { nickname: "Ada" },
    message_type: "text",
    body: "hello dto",
    media_url: null,
    media_expires_at: null,
    preview_text: "hello dto",
    created_at: "2026-04-28T12:00:00.000Z",
    revision: "5",
    idempotency: {
      operation_id: "op-response",
      replayed: false
    }
  });
});
