import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const now = new Date("2026-04-29T11:00:00.000Z");
const family = { familyId: "family-1", state: "active" };
const chat = { chatId: "congress-1", familyId: "family-1", createdAt: now };
const activeMember = { familyId: "family-1", characterId: "char-1", state: "active" };
const activeElder = { familyId: "family-1", characterId: "char-1", state: "active" };

test("persistent congress chat requires an active family", () => {
  const result = backend.createPersistentCongressChat({ chatId: "congress-1", family, createdAt: now });

  assert.equal(result.chatId, "congress-1");
  assert.equal(result.familyId, "family-1");
  assert.throws(
    () => backend.createPersistentCongressChat({ chatId: "congress-2", family: { familyId: "family-1", state: "archived" }, createdAt: now }),
    { code: "CONGRESS_ACCESS_DENIED" }
  );
});

test("congress access requires active member and active elder", () => {
  assert.doesNotThrow(() => backend.assertCanAccessCongress({ family, member: activeMember, elder: activeElder, actorCharacterId: "char-1" }));

  assert.throws(
    () => backend.assertCanAccessCongress({ family, member: null, elder: null, actorCharacterId: "char-1" }),
    { code: "FAMILY_MEMBERSHIP_REQUIRED" }
  );
  assert.throws(
    () => backend.assertCanAccessCongress({ family, member: { ...activeMember, state: "left" }, elder: activeElder, actorCharacterId: "char-1" }),
    { code: "FAMILY_MEMBERSHIP_REQUIRED" }
  );
  assert.throws(
    () => backend.assertCanAccessCongress({ family, member: activeMember, elder: { ...activeElder, state: "removed" }, actorCharacterId: "char-1" }),
    { code: "CONGRESS_ACCESS_DENIED" }
  );
});

test("create congress message preserves participant-only family boundary", () => {
  const message = backend.createCongressMessage({
    chat,
    family,
    member: activeMember,
    elder: activeElder,
    actorCharacterId: "char-1",
    messageId: "msg-1",
    messageType: "text",
    body: "council update",
    createdAt: now
  });

  assert.equal(message.familyId, "family-1");
  assert.equal(message.authorCharacterId, "char-1");
  assert.throws(
    () => backend.createCongressMessage({
      chat,
      family: { familyId: "family-2", state: "active" },
      member: { familyId: "family-2", characterId: "char-1", state: "active" },
      elder: { familyId: "family-2", characterId: "char-1", state: "active" },
      actorCharacterId: "char-1",
      messageId: "msg-2",
      messageType: "text",
      body: "wrong family",
      createdAt: now
    }),
    { code: "CONGRESS_ACCESS_DENIED" }
  );
});

test("read congress messages returns history only for current active elder", () => {
  const messages = [
    { familyId: "family-1", chatId: "congress-1", messageId: "msg-1", authorCharacterId: "char-1", messageType: "text", body: "one", createdAt: now },
    { familyId: "family-2", chatId: "congress-2", messageId: "msg-2", authorCharacterId: "char-9", messageType: "text", body: "two", createdAt: now }
  ];

  assert.deepEqual(backend.visibleCongressMessages({ family, member: activeMember, elder: activeElder, actorCharacterId: "char-1", messages }).map((message) => message.messageId), ["msg-1"]);
  assert.throws(
    () => backend.visibleCongressMessages({ family, member: { ...activeMember, state: "leave_requested" }, elder: activeElder, actorCharacterId: "char-1", messages }),
    { code: "FAMILY_MEMBERSHIP_REQUIRED" }
  );
});
