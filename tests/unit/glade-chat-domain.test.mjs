import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const now = new Date("2026-04-28T10:00:00.000Z");

function snapshot(latitude, longitude, accuracyMeters = 10) {
  return {
    point: { latitude, longitude },
    capturedAt: now,
    accuracyMeters
  };
}

function verified(latitude, longitude) {
  return {
    evidenceKind: "verified",
    location: snapshot(latitude, longitude),
    locationState: "clean",
    canAuthorizeExactActions: true
  };
}

test("assigns leader to initiator, first five followers to guards and later followers to members", () => {
  assert.equal(backend.assignGladeParticipantRole(0), "leader");
  for (const joinedOrder of [1, 2, 3, 4, 5]) {
    assert.equal(backend.assignGladeParticipantRole(joinedOrder), "guard");
  }
  assert.equal(backend.assignGladeParticipantRole(6), "member");
});

test("computes active participant glade centers only from exact location evidence", () => {
  const participants = [
    backend.createGladeParticipant({ characterId: "leader", joinedOrder: 0, locationEvidence: verified(55.751244, 37.618423) }),
    backend.createGladeParticipant({ characterId: "left", joinedOrder: 1, state: "left", locationEvidence: verified(55.7517, 37.6189) }),
    backend.createGladeParticipant({
      characterId: "display-only",
      joinedOrder: 2,
      locationEvidence: { evidenceKind: "display", location: snapshot(55.752, 37.619) }
    })
  ];

  assert.deepEqual(backend.activeParticipantGladeCenters(participants), [
    { characterId: "leader", location: snapshot(55.751244, 37.618423) }
  ]);
});

test("allows nonparticipant reader inside any active participant 50m glade", () => {
  const participants = [
    backend.createGladeParticipant({ characterId: "leader", joinedOrder: 0, locationEvidence: verified(55.751244, 37.618423) }),
    backend.createGladeParticipant({ characterId: "guard", joinedOrder: 1, locationEvidence: verified(55.752244, 37.618423) })
  ];

  const decision = backend.canReadGladeChat({
    viewerCharacterId: "near-guard",
    viewerLocationEvidence: verified(55.752244, 37.6189),
    participants
  });

  assert.equal(decision.canRead, true);
  assert.equal(decision.reason, "inside_participant_glade");
  assert.equal(decision.matchedParticipantId, "guard");
  assert.equal(decision.distanceMeters <= backend.gladeRadiusMeters, true);
});

test("denies nonparticipant reader outside all participant glades", () => {
  const participants = [
    backend.createGladeParticipant({ characterId: "leader", joinedOrder: 0, locationEvidence: verified(55.751244, 37.618423) })
  ];

  const decision = backend.canReadGladeChat({
    viewerCharacterId: "far-reader",
    viewerLocationEvidence: verified(55.761244, 37.618423),
    participants
  });

  assert.equal(decision.canRead, false);
  assert.equal(decision.reason, "outside_glade");
  assert.equal(decision.matchedParticipantId, null);
});

test("retains participant read access after leaving glade without current exact location", () => {
  const participants = [
    backend.createGladeParticipant({ characterId: "leader", joinedOrder: 0, locationEvidence: verified(55.751244, 37.618423) }),
    backend.createGladeParticipant({ characterId: "left-participant", joinedOrder: 1, state: "left", retainedAccess: true })
  ];

  const decision = backend.canReadGladeChat({
    viewerCharacterId: "left-participant",
    viewerLocationEvidence: null,
    participants
  });

  assert.equal(decision.canRead, true);
  assert.equal(decision.reason, "participant_retained_access");
  assert.equal(decision.matchedParticipantId, "left-participant");
});

test("does not accept display location evidence for exact glade eligibility", () => {
  const participants = [
    backend.createGladeParticipant({ characterId: "leader", joinedOrder: 0, locationEvidence: verified(55.751244, 37.618423) })
  ];

  const decision = backend.canReadGladeChat({
    viewerCharacterId: "display-reader",
    viewerLocationEvidence: { evidenceKind: "display", location: snapshot(55.751244, 37.618423) },
    participants
  });

  assert.equal(decision.canRead, false);
  assert.equal(decision.reason, "invalid_location_evidence");
});

test("requires clean exact-action evidence for nonparticipant glade eligibility", () => {
  const participants = [
    backend.createGladeParticipant({ characterId: "leader", joinedOrder: 0, locationEvidence: verified(55.751244, 37.618423) })
  ];

  for (const viewerLocationEvidence of [
    { evidenceKind: "verified", location: snapshot(55.751244, 37.618423), locationState: "suspicious", canAuthorizeExactActions: true },
    { evidenceKind: "verified", location: snapshot(55.751244, 37.618423), locationState: "clean", canAuthorizeExactActions: false },
    { evidenceKind: "verified", location: snapshot(55.751244, 37.618423) }
  ]) {
    const decision = backend.canReadGladeChat({
      viewerCharacterId: "reader",
      viewerLocationEvidence,
      participants
    });
    assert.equal(decision.canRead, false);
    assert.equal(decision.reason, "invalid_location_evidence");
  }
});

test("creates text messages up to 4096 characters and rejects longer bodies", () => {
  const body = "a".repeat(backend.gladeTextMessageMaxLength);
  const message = backend.createGladeChatMessage({
    chatId: "glade-1",
    messageId: "msg-1",
    authorCharacterId: "char-1",
    messageType: "text",
    body,
    createdAt: now
  });

  assert.equal(message.body.length, backend.gladeTextMessageMaxLength);
  assert.equal(message.expiresAt, null);

  assert.throws(
    () => backend.createGladeChatMessage({
      chatId: "glade-1",
      messageId: "msg-2",
      authorCharacterId: "char-1",
      messageType: "text",
      body: `${body}b`,
      createdAt: now
    }),
    { code: "GLADE_MESSAGE_TOO_LONG" }
  );
});

test("media message contract expires after five minutes", () => {
  const message = backend.createGladeChatMessage({
    chatId: "glade-1",
    messageId: "msg-media",
    authorCharacterId: "char-1",
    messageType: "media",
    media: { mediaId: "media-1", mediaType: "image" },
    createdAt: now
  });

  assert.equal(message.media.ttlMilliseconds, backend.gladeMediaTtlMilliseconds);
  assert.equal(message.expiresAt.toISOString(), new Date(now.getTime() + 5 * 60 * 1000).toISOString());
});

test("first message joins sender and activates chat", () => {
  const result = backend.joinSenderForFirstMessage({
    senderCharacterId: "char-1",
    participants: []
  });

  assert.equal(result.joined, true);
  assert.equal(result.participants[0].characterId, "char-1");
  assert.equal(result.participants[0].role, "leader");
});

test("inactive glade prompts after five minutes and closes one minute later without response", () => {
  const prompt = backend.evaluateGladeLifecycle({
    snapshot: {
      state: "active",
      lastMessageAt: now
    },
    now: new Date(now.getTime() + backend.gladeInactivePromptAfterMilliseconds)
  });

  assert.equal(prompt.kind, "close_prompt_started");
  assert.equal(prompt.state, "close_prompt");

  const closed = backend.evaluateGladeLifecycle({
    snapshot: {
      state: "close_prompt",
      lastMessageAt: now,
      closePromptStartedAt: prompt.closePromptStartedAt
    },
    now: new Date(prompt.closePromptStartedAt.getTime() + backend.gladeCloseAfterPromptMilliseconds)
  });

  assert.equal(closed.kind, "closed");
  assert.equal(closed.state, "ended");
});

test("close prompt response keeps glade active", () => {
  const response = backend.keepGladeOpenFromClosePrompt({
    state: "close_prompt",
    respondedAt: now
  });

  assert.equal(response.state, "active");
  assert.equal(response.lastMessageAt, now);
  assert.equal(response.closePromptStartedAt, null);
});

test("pin limit is five per player", () => {
  backend.assertCanPinGladeMessage({ characterId: "char-1", existingPinnedCountForCharacter: 4 });
  assert.throws(
    () => backend.assertCanPinGladeMessage({ characterId: "char-1", existingPinnedCountForCharacter: 5 }),
    { code: "GLADE_PIN_LIMIT_REACHED" }
  );
});
