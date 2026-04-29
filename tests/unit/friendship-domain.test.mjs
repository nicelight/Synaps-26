import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const occurredAt = new Date("2026-04-28T14:00:00.000Z");

function progressMessage(chatId, messageId, authorCharacterId, conversationKind = "public_glade") {
  return {
    sourceSlice: "glade-chat",
    conversationKind,
    chatId,
    messageId,
    authorCharacterId,
    occurredAt
  };
}

function publicMessages(chatId, authorCharacterId, count, prefix = authorCharacterId) {
  return Array.from({ length: count }, (_, index) => progressMessage(chatId, `${prefix}-${index + 1}`, authorCharacterId));
}

function unlockedProgress() {
  return backend.evaluateFriendshipProgress({
    firstCharacterId: "char-a",
    secondCharacterId: "char-b",
    messages: [
      ...publicMessages("glade-1", "char-a", 10),
      ...publicMessages("glade-1", "char-b", 10)
    ]
  });
}

function evidence(latitude, longitude, capturedAt = new Date("2026-04-28T16:00:00.000Z")) {
  return {
    evidenceKind: "verified_location",
    locationState: "clean",
    canAuthorizeExactActions: true,
    point: { latitude, longitude },
    capturedAt,
    accuracyMeters: 3
  };
}

test("unlocks friendship progress after both characters write ten messages each in the same public glade chat", () => {
  const decision = backend.evaluateFriendshipProgress({
    firstCharacterId: "char-a",
    secondCharacterId: "char-b",
    messages: [
      ...publicMessages("glade-1", "char-a", backend.friendshipRequiredPublicGladeMessagesPerCharacter),
      ...publicMessages("glade-1", "char-b", backend.friendshipRequiredPublicGladeMessagesPerCharacter)
    ]
  });

  assert.equal(decision.unlocked, true);
  assert.equal(decision.buttonState, "progress_unlocked");
  assert.equal(decision.eligibleChatId, "glade-1");
  assert.deepEqual(decision.chatProgress, [{
    chatId: "glade-1",
    firstCharacterMessageCount: 10,
    secondCharacterMessageCount: 10,
    firstCharacterPassed: true,
    secondCharacterPassed: true,
    unlocked: true
  }]);
});

test("keeps friend button locked until both same-chat progress counters pass", () => {
  const decision = backend.evaluateFriendshipProgress({
    firstCharacterId: "char-a",
    secondCharacterId: "char-b",
    messages: [
      ...publicMessages("glade-1", "char-a", 10),
      ...publicMessages("glade-1", "char-b", 9)
    ]
  });

  assert.equal(decision.unlocked, false);
  assert.equal(decision.buttonState, "locked");
  assert.equal(decision.eligibleChatId, null);
  assert.equal(decision.chatProgress[0].firstCharacterPassed, true);
  assert.equal(decision.chatProgress[0].secondCharacterPassed, false);
});

test("does not combine counters from different public glade chats", () => {
  const decision = backend.evaluateFriendshipProgress({
    firstCharacterId: "char-a",
    secondCharacterId: "char-b",
    messages: [
      ...publicMessages("glade-1", "char-a", 10),
      ...publicMessages("glade-2", "char-b", 10)
    ]
  });

  assert.equal(decision.unlocked, false);
  assert.equal(decision.buttonState, "locked");
  assert.deepEqual(decision.chatProgress.map((progress) => ({
    chatId: progress.chatId,
    first: progress.firstCharacterMessageCount,
    second: progress.secondCharacterMessageCount,
    unlocked: progress.unlocked
  })), [
    { chatId: "glade-1", first: 10, second: 0, unlocked: false },
    { chatId: "glade-2", first: 0, second: 10, unlocked: false }
  ]);
});

test("ignores private whisper, district and congress messages for friendship progress", () => {
  const decision = backend.evaluateFriendshipProgress({
    firstCharacterId: "char-a",
    secondCharacterId: "char-b",
    messages: [
      ...publicMessages("glade-1", "char-a", 9),
      ...publicMessages("glade-1", "char-b", 9),
      ...publicMessages("whisper-1", "char-a", 10, "wa").map((message) => ({ ...message, conversationKind: "private_whisper" })),
      ...publicMessages("district-1", "char-b", 10, "db").map((message) => ({ ...message, conversationKind: "district" })),
      progressMessage("congress-1", "congress-a", "char-a", "congress"),
      progressMessage("congress-1", "congress-b", "char-b", "congress")
    ]
  });

  assert.equal(decision.unlocked, false);
  assert.equal(decision.buttonState, "locked");
  assert.equal(decision.chatProgress.length, 1);
  assert.equal(decision.chatProgress[0].chatId, "glade-1");
  assert.equal(decision.chatProgress[0].firstCharacterMessageCount, 9);
  assert.equal(decision.chatProgress[0].secondCharacterMessageCount, 9);
});

test("deduplicates repeated glade progress inputs by message id", () => {
  const decision = backend.evaluateFriendshipProgress({
    firstCharacterId: "char-a",
    secondCharacterId: "char-b",
    messages: [
      ...publicMessages("glade-1", "char-a", 9),
      progressMessage("glade-1", "duplicate", "char-a"),
      progressMessage("glade-1", "duplicate", "char-a"),
      ...publicMessages("glade-1", "char-b", 10)
    ]
  });

  assert.equal(decision.unlocked, true);
  assert.equal(decision.chatProgress[0].firstCharacterMessageCount, 10);
  assert.equal(decision.chatProgress[0].secondCharacterMessageCount, 10);
});

test("rejects invalid friendship pair and non glade-chat sources", () => {
  assert.throws(
    () => backend.evaluateFriendshipProgress({ firstCharacterId: "char-a", secondCharacterId: "char-a", messages: [] }),
    { code: "FRIENDSHIP_PAIR_INVALID" }
  );

  assert.throws(
    () => backend.evaluateFriendshipProgress({
      firstCharacterId: "char-a",
      secondCharacterId: "char-b",
      messages: [{ ...progressMessage("glade-1", "msg-1", "char-a"), sourceSlice: "district-chat" }]
    }),
    { code: "FRIENDSHIP_PROGRESS_SOURCE_INVALID" }
  );
});

test("creates a waiting friendship handshake after the first fresh verified confirmation", () => {
  const now = new Date("2026-04-28T16:00:00.000Z");
  const decision = backend.confirmFriendshipHandshake({
    requestId: "request-1",
    actorCharacterId: "char-a",
    counterpartCharacterId: "char-b",
    progress: unlockedProgress(),
    evidence: evidence(55, 37, now),
    now
  });

  assert.equal(decision.friendshipEstablished, false);
  assert.equal(decision.state, "waiting_counterpart");
  assert.equal(decision.actionRequiredByCharacterId, "char-b");
  assert.equal(decision.request.counterpartConfirmBefore.toISOString(), "2026-04-28T16:00:05.000Z");
  assert.equal(decision.request.expiresAt.toISOString(), "2026-04-28T16:00:10.000Z");
});

test("establishes friendship only when counterpart confirms within five meters and five second window", () => {
  const now = new Date("2026-04-28T16:00:00.000Z");
  const first = backend.confirmFriendshipHandshake({
    requestId: "request-1",
    actorCharacterId: "char-a",
    counterpartCharacterId: "char-b",
    progress: unlockedProgress(),
    evidence: evidence(55, 37, now),
    now
  });
  const secondNow = new Date("2026-04-28T16:00:04.000Z");

  const second = backend.confirmFriendshipHandshake({
    requestId: "request-1",
    actorCharacterId: "char-b",
    counterpartCharacterId: "char-a",
    progress: unlockedProgress(),
    existingRequest: first.request,
    evidence: evidence(55.00003, 37, secondNow),
    now: secondNow
  });

  assert.equal(second.friendshipEstablished, true);
  assert.equal(second.state, "established");
  assert.equal(second.friendshipId, "friendship-char-a-char-b");
});

test("blocks friendship establishment when handshake distance is greater than five meters", () => {
  const now = new Date("2026-04-28T16:00:00.000Z");
  const first = backend.confirmFriendshipHandshake({
    requestId: "request-1",
    actorCharacterId: "char-a",
    counterpartCharacterId: "char-b",
    progress: unlockedProgress(),
    evidence: evidence(55, 37, now),
    now
  });

  assert.throws(
    () => backend.confirmFriendshipHandshake({
      requestId: "request-1",
      actorCharacterId: "char-b",
      counterpartCharacterId: "char-a",
      progress: unlockedProgress(),
      existingRequest: first.request,
      evidence: evidence(55.00008, 37, new Date("2026-04-28T16:00:04.000Z")),
      now: new Date("2026-04-28T16:00:04.000Z")
    }),
    { code: "HANDSHAKE_DISTANCE_REQUIRED" }
  );
});

test("rejects stale, suspicious and display-only handshake evidence", () => {
  const now = new Date("2026-04-28T16:00:20.000Z");

  assert.throws(
    () => backend.confirmFriendshipHandshake({
      requestId: "request-1",
      actorCharacterId: "char-a",
      counterpartCharacterId: "char-b",
      progress: unlockedProgress(),
      evidence: evidence(55, 37, new Date("2026-04-28T16:00:09.999Z")),
      now
    }),
    { code: "HANDSHAKE_LOCATION_STALE" }
  );

  assert.throws(
    () => backend.confirmFriendshipHandshake({
      requestId: "request-1",
      actorCharacterId: "char-a",
      counterpartCharacterId: "char-b",
      progress: unlockedProgress(),
      evidence: { ...evidence(55, 37, now), locationState: "suspicious" },
      now
    }),
    { code: "HANDSHAKE_VERIFIED_LOCATION_REQUIRED" }
  );

  assert.throws(
    () => backend.confirmFriendshipHandshake({
      requestId: "request-1",
      actorCharacterId: "char-a",
      counterpartCharacterId: "char-b",
      progress: unlockedProgress(),
      evidence: { ...evidence(55, 37, now), evidenceKind: "display_location" },
      now
    }),
    { code: "HANDSHAKE_VERIFIED_LOCATION_REQUIRED" }
  );
});

test("does not create friendship when progress is still locked or confirmation windows expired", () => {
  const now = new Date("2026-04-28T16:00:00.000Z");
  const lockedProgress = backend.evaluateFriendshipProgress({
    firstCharacterId: "char-a",
    secondCharacterId: "char-b",
    messages: [
      ...publicMessages("glade-1", "char-a", 10),
      ...publicMessages("glade-1", "char-b", 9)
    ]
  });

  assert.throws(
    () => backend.confirmFriendshipHandshake({
      requestId: "request-1",
      actorCharacterId: "char-a",
      counterpartCharacterId: "char-b",
      progress: lockedProgress,
      evidence: evidence(55, 37, now),
      now
    }),
    { code: "FRIENDSHIP_PROGRESS_INSUFFICIENT" }
  );

  const first = backend.confirmFriendshipHandshake({
    requestId: "request-1",
    actorCharacterId: "char-a",
    counterpartCharacterId: "char-b",
    progress: unlockedProgress(),
    evidence: evidence(55, 37, now),
    now
  });

  assert.throws(
    () => backend.confirmFriendshipHandshake({
      requestId: "request-1",
      actorCharacterId: "char-b",
      counterpartCharacterId: "char-a",
      progress: unlockedProgress(),
      existingRequest: first.request,
      evidence: evidence(55.00003, 37, new Date("2026-04-28T16:00:06.000Z")),
      now: new Date("2026-04-28T16:00:06.000Z")
    }),
    { code: "FRIENDSHIP_CONFIRMATION_WINDOW_EXPIRED" }
  );

  const expired = backend.expireFriendshipHandshakeRequest({
    request: first.request,
    now: new Date("2026-04-28T16:00:11.000Z")
  });
  assert.equal(expired.state, "expired");
});
