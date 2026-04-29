import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const now = new Date("2026-04-29T11:00:00.000Z");
const access = {
  family: { familyId: "family-1", state: "active" },
  member: { familyId: "family-1", characterId: "char-1", state: "active" },
  elder: { familyId: "family-1", characterId: "char-1", state: "active" }
};
const chat = { chatId: "congress-1", familyId: "family-1", createdAt: now };

function command(overrides = {}) {
  return {
    actorCharacterId: "char-1",
    access,
    chat,
    request: {
      operation_id: "op-congress-send-1",
      message_id: "msg-1",
      message_type: "text",
      body: "hello congress"
    },
    occurredAt: now,
    authorPublic: { nickname: "Ada" },
    ...overrides
  };
}

test("send congress message is idempotent and emits safe event draft", () => {
  const store = backend.createInMemoryCongressMessageIdempotencyStore();
  const first = backend.sendCongressMessage({ ...command(), idempotencyStore: store });
  const replay = backend.sendCongressMessage({ ...command(), idempotencyStore: store });

  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(first.outboxEventDraft.eventType, "congress.message_sent");
  assert.equal(first.outboxEventDraft.owningSlice, "congress-chat");
  assert.equal(first.outboxEventDraft.topicKey, "family:family-1:congress");
  assert.deepEqual(Object.keys(first.outboxEventDraft.payload).sort(), [
    "author_character_id",
    "author_public",
    "body",
    "chat_id",
    "family_id",
    "message_id",
    "message_type",
    "occurred_at",
    "preview",
    "revision"
  ].sort());
  assert.equal(JSON.stringify(first.outboxEventDraft.payload).includes("account_id"), false);
  assert.equal(JSON.stringify(first.outboxEventDraft.payload).includes("verified_location"), false);
});

test("same-payload replay after elder removal is denied without exposing stored content", () => {
  const store = backend.createInMemoryCongressMessageIdempotencyStore();
  backend.sendCongressMessage({ ...command(), idempotencyStore: store });

  assert.throws(
    () => backend.sendCongressMessage({ ...command({ access: { ...access, elder: { ...access.elder, state: "removed" } } }), idempotencyStore: store }),
    { code: "CONGRESS_ACCESS_DENIED" }
  );
});

test("same-payload replay after member leave is denied without exposing stored content", () => {
  const store = backend.createInMemoryCongressMessageIdempotencyStore();
  backend.sendCongressMessage({ ...command(), idempotencyStore: store });

  assert.throws(
    () => backend.sendCongressMessage({ ...command({ access: { ...access, member: { ...access.member, state: "left" } } }), idempotencyStore: store }),
    { code: "CONGRESS_ACCESS_DENIED" }
  );
});

test("send congress message rejects operation_id reuse with different payload", () => {
  const store = backend.createInMemoryCongressMessageIdempotencyStore();
  backend.sendCongressMessage({ ...command(), idempotencyStore: store });

  assert.throws(
    () => backend.sendCongressMessage({ ...command({ request: { ...command().request, body: "changed" } }), idempotencyStore: store }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("operation_id mismatch wins after current access is lost", () => {
  const store = backend.createInMemoryCongressMessageIdempotencyStore();
  backend.sendCongressMessage({ ...command(), idempotencyStore: store });

  assert.throws(
    () => backend.sendCongressMessage({
      ...command({
        access: { ...access, family: null, member: null, elder: null },
        request: { ...command().request, body: "changed" }
      }),
      idempotencyStore: store
    }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("send and read commands reject non-elder and member leave revocation", () => {
  assert.throws(
    () => backend.sendCongressMessage(command({ access: { ...access, elder: null } })),
    { code: "CONGRESS_ACCESS_DENIED" }
  );
  assert.throws(
    () => backend.readCongressMessages({
      actorCharacterId: "char-1",
      access: { ...access, member: { ...access.member, state: "left" } },
      messages: []
    }),
    { code: "FAMILY_MEMBERSHIP_REQUIRED" }
  );
});
