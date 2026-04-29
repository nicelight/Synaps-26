import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const occurredAt = new Date("2026-04-28T15:00:00.000Z");

function gladeInput(chatId, messageId, authorCharacterId, isPublicGlade = true) {
  return backend.gladeMessageToFriendshipProgressInput({ chatId, messageId, authorCharacterId, occurredAt, isPublicGlade });
}

test("friendship application queries explicit glade-chat progress inputs without mutating glade-chat state", async () => {
  const messages = [
    ...Array.from({ length: 10 }, (_, index) => gladeInput("glade-1", `a-${index + 1}`, "char-a")),
    ...Array.from({ length: 10 }, (_, index) => gladeInput("glade-1", `b-${index + 1}`, "char-b"))
  ];
  const calls = [];

  const decision = await backend.queryFriendshipProgress({
    firstCharacterId: "char-a",
    secondCharacterId: "char-b",
    reader: {
      findProgressMessagesForPair: (input) => {
        calls.push(input);
        return { messages };
      }
    }
  });

  assert.deepEqual(calls, [{ firstCharacterId: "char-a", secondCharacterId: "char-b" }]);
  assert.equal(decision.unlocked, true);
  assert.equal(decision.buttonState, "progress_unlocked");
  assert.equal(decision.eligibleChatId, "glade-1");
});

test("glade message adapter marks explicit public glade messages as progress inputs", () => {
  const input = gladeInput("glade-1", "msg-1", "char-a");

  assert.deepEqual(input, {
    sourceSlice: "glade-chat",
    conversationKind: "public_glade",
    chatId: "glade-1",
    messageId: "msg-1",
    authorCharacterId: "char-a",
    occurredAt
  });
});

test("glade message adapter ignores private or non-public glade messages", async () => {
  const privateMessage = gladeInput("glade-1", "private-1", "char-a", false);
  const messages = [
    ...Array.from({ length: 10 }, (_, index) => gladeInput("glade-1", `a-${index + 1}`, "char-a")),
    ...Array.from({ length: 10 }, (_, index) => gladeInput("glade-1", `b-${index + 1}`, "char-b", false))
  ].filter(Boolean);

  assert.equal(privateMessage, null);

  const decision = await backend.queryFriendshipProgress({
    firstCharacterId: "char-a",
    secondCharacterId: "char-b",
    reader: {
      findProgressMessagesForPair: () => ({ messages })
    }
  });

  assert.equal(decision.unlocked, false);
  assert.equal(decision.buttonState, "locked");
  assert.equal(decision.eligibleChatId, null);
  assert.deepEqual(decision.chatProgress, [{
    chatId: "glade-1",
    firstCharacterMessageCount: 10,
    secondCharacterMessageCount: 0,
    firstCharacterPassed: true,
    secondCharacterPassed: false,
    unlocked: false
  }]);
});
