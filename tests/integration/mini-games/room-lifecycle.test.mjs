import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const now = new Date("2026-04-29T10:00:00.000Z");
const verifiedLocation = {
  point: { latitude: 55.75, longitude: 37.61 },
  capturedAt: now,
  accuracyMeters: 10
};

function cleanEligibility(overrides = {}) {
  return {
    locationState: "clean",
    verifiedLocation,
    canAuthorizeExactActions: true,
    currentSocialSpotId: "spot-social-1",
    trustLevel: "clean",
    ...overrides
  };
}

function createHarness(definitions = [definition()]) {
  const rooms = new Map();
  const participants = new Map();
  const sessions = new Map();
  const operations = new Map();
  const events = [];
  const commits = [];
  const definitionsById = new Map(definitions.map((item) => [item.id, item]));

  const repository = {
    findDefinitionById: (definitionId) => definitionsById.get(definitionId) ?? null,
    findRoomById: (roomId) => rooms.get(roomId) ?? null,
    listParticipantsByRoomId: (roomId) => [...participants.values()].filter((participant) => participant.roomId === roomId),
    findParticipantByRoomAndCharacter: ({ roomId, characterId }) => [...participants.values()]
      .find((participant) => participant.roomId === roomId && participant.characterId === characterId) ?? null,
    findActiveSessionByRoomId: (roomId) => [...sessions.values()]
      .find((session) => session.roomId === roomId && session.state === "active") ?? null,
    findLifecycleOperation: (operationKey) => operations.get(operationKey) ?? null,
    commitLifecycleMutation: (commit) => {
      commits.push(commit);
      for (const room of commit.upsertRooms ?? []) {
        rooms.set(room.id, room);
      }
      for (const participant of commit.upsertParticipants ?? []) {
        participants.set(participant.id, participant);
      }
      for (const session of commit.upsertSessions ?? []) {
        sessions.set(session.id, session);
      }
      events.push(commit.outboxEvent);
      operations.set(commit.idempotencyRecord.operationKey, commit.idempotencyRecord);
    },
    saveRoom: () => assert.fail("lifecycle commands must use commitLifecycleMutation, not saveRoom"),
    saveParticipant: () => assert.fail("lifecycle commands must use commitLifecycleMutation, not saveParticipant"),
    saveSession: () => assert.fail("lifecycle commands must use commitLifecycleMutation, not saveSession"),
    updateRoom: () => assert.fail("lifecycle commands must use commitLifecycleMutation, not updateRoom"),
    updateParticipant: () => assert.fail("lifecycle commands must use commitLifecycleMutation, not updateParticipant"),
    updateSession: () => assert.fail("lifecycle commands must use commitLifecycleMutation, not updateSession")
  };
  const idempotency = {
    findOperation: () => assert.fail("lifecycle commands must use repository.findLifecycleOperation"),
    saveOperation: () => assert.fail("lifecycle commands must include idempotency in the atomic commit")
  };
  const outbox = { write: () => assert.fail("lifecycle commands must include outbox in the atomic commit") };
  return { repository, idempotency, outbox, rooms, participants, sessions, operations, events, commits };
}

function definition(overrides = {}) {
  return backend.createMiniGameDefinition({
    id: "definition-1",
    key: "local_quiz",
    name: "Local Quiz",
    minParticipants: 2,
    maxParticipants: 3,
    requiresSocialSpot: true,
    active: true,
    ...overrides
  });
}

async function createRoom(harness, overrides = {}) {
  return backend.createMiniGameRoomLifecycle({
    repository: harness.repository,
    operationId: "op-create",
    actorCharacterId: "char-host",
    definitionId: "definition-1",
    roomId: "room-1",
    participantId: "participant-host",
    now,
    eligibility: cleanEligibility(),
    ...overrides
  });
}

async function joinRoom(harness, characterId, participantId, operationId, overrides = {}) {
  return backend.joinMiniGameRoomLifecycle({
    repository: harness.repository,
    operationId,
    actorCharacterId: characterId,
    roomId: "room-1",
    participantId,
    now,
    eligibility: cleanEligibility(),
    ...overrides
  });
}

test("mini-game lifecycle creates, joins, starts, leaves and cancels with safe events", async () => {
  const harness = createHarness();
  const created = await createRoom(harness);
  const joined = await joinRoom(harness, "char-guest", "participant-guest", "op-join");
  const started = await backend.startMiniGameRoomLifecycle({
    repository: harness.repository,
    operationId: "op-start",
    actorCharacterId: "char-host",
    roomId: "room-1",
    sessionId: "session-1",
    now,
    eligibility: cleanEligibility()
  });
  const left = await backend.leaveMiniGameRoomLifecycle({
    repository: harness.repository,
    operationId: "op-leave",
    actorCharacterId: "char-guest",
    roomId: "room-1",
    now
  });
  const cancelled = await backend.cancelMiniGameRoomLifecycle({
    repository: harness.repository,
    operationId: "op-cancel",
    actorCharacterId: "char-host",
    roomId: "room-1",
    now
  });

  assert.equal(created.room.state, "waiting");
  assert.equal(joined.participant.trustWarning, "none");
  assert.equal(started.room.state, "started");
  assert.equal(started.session.state, "active");
  assert.equal(left.participant.state, "left");
  assert.equal(cancelled.room.state, "cancelled");
  assert.equal(cancelled.session.state, "cancelled");
  assert.equal(harness.commits.length, 5);
  assert.deepEqual(harness.events.map((event) => event.eventType), [
    "mini_game.room_created",
    "mini_game.participant_joined",
    "mini_game.started",
    "mini_game.participant_left",
    "mini_game.cancelled"
  ]);
  for (const event of harness.events) {
    assert.equal(event.owningSlice, "local-minigame-foundation");
    assert.equal(event.eventGroup, "mini_game.*");
    assert.doesNotMatch(JSON.stringify(event.payload), /display_location|verified_location|latitude|longitude|reward|dataset|gameplay|inventory|score/i);
  }
});

test("mini-game lifecycle persists state, outbox and idempotency through one atomic commit payload", async () => {
  const harness = createHarness();
  const created = await createRoom(harness);

  assert.equal(harness.commits.length, 1);
  const [commit] = harness.commits;
  assert.equal(commit.idempotencyRecord.operationKey, "char-host:mini-game:create-room:op-create");
  assert.equal(commit.idempotencyRecord.result, created);
  assert.equal(commit.outboxEvent, created.event);
  assert.deepEqual(commit.upsertRooms, [created.room]);
  assert.deepEqual(commit.upsertParticipants, [created.participant]);
  assert.deepEqual(commit.upsertSessions, undefined);
  assert.equal(harness.rooms.get("room-1"), created.room);
  assert.equal(harness.participants.get("participant-host"), created.participant);
  assert.equal(harness.events[0], created.event);
  assert.equal(harness.operations.get(commit.idempotencyRecord.operationKey), commit.idempotencyRecord);
});

test("mini-game lifecycle rejects missing verified location even when display location exists", async () => {
  const harness = createHarness();

  await assert.rejects(
    () => createRoom(harness, {
      eligibility: cleanEligibility({
        locationState: "suspicious",
        verifiedLocation: null,
        displayLocation: verifiedLocation,
        canAuthorizeExactActions: false
      })
    }),
    { code: "MINI_GAME_LOCATION_REQUIRED" }
  );
  assert.equal(harness.rooms.size, 0);
  assert.equal(harness.events.length, 0);
});

test("mini-game lifecycle enforces social spot requirement for create, join and start", async () => {
  const createHarnessWithoutSpot = createHarness();
  await assert.rejects(
    () => createRoom(createHarnessWithoutSpot, { eligibility: cleanEligibility({ currentSocialSpotId: null }) }),
    { code: "MINI_GAME_SOCIAL_SPOT_REQUIRED" }
  );

  const joinHarness = createHarness();
  await createRoom(joinHarness);
  await assert.rejects(
    () => joinRoom(joinHarness, "char-guest", "participant-guest", "op-join", {
      eligibility: cleanEligibility({ currentSocialSpotId: "spot-other" })
    }),
    { code: "MINI_GAME_SOCIAL_SPOT_REQUIRED" }
  );

  const startHarness = createHarness();
  await createRoom(startHarness);
  await joinRoom(startHarness, "char-guest", "participant-guest", "op-join");
  await assert.rejects(
    () => backend.startMiniGameRoomLifecycle({
      repository: startHarness.repository,
      operationId: "op-start",
      actorCharacterId: "char-host",
      roomId: "room-1",
      sessionId: "session-1",
      now,
      eligibility: cleanEligibility({ currentSocialSpotId: "spot-other" })
    }),
    { code: "MINI_GAME_SOCIAL_SPOT_REQUIRED" }
  );
});

test("mini-game lifecycle enforces capacity, participant minimum and host-only start/cancel", async () => {
  const harness = createHarness();
  await createRoom(harness);

  await assert.rejects(
    () => backend.startMiniGameRoomLifecycle({
      repository: harness.repository,
      operationId: "op-start-too-early",
      actorCharacterId: "char-host",
      roomId: "room-1",
      sessionId: "session-1",
      now,
      eligibility: cleanEligibility()
    }),
    { code: "MINI_GAME_PARTICIPANTS_INSUFFICIENT" }
  );
  await joinRoom(harness, "char-guest-a", "participant-a", "op-join-a");
  await joinRoom(harness, "char-guest-b", "participant-b", "op-join-b");
  await assert.rejects(
    () => joinRoom(harness, "char-guest-c", "participant-c", "op-join-c"),
    { code: "MINI_GAME_ROOM_FULL" }
  );
  await assert.rejects(
    () => backend.startMiniGameRoomLifecycle({
      repository: harness.repository,
      operationId: "op-start-non-host",
      actorCharacterId: "char-guest-a",
      roomId: "room-1",
      sessionId: "session-1",
      now,
      eligibility: cleanEligibility()
    }),
    { code: "MINI_GAME_ROOM_HOST_REQUIRED" }
  );
  await assert.rejects(
    () => backend.cancelMiniGameRoomLifecycle({
      repository: harness.repository,
      operationId: "op-cancel-non-host",
      actorCharacterId: "char-guest-a",
      roomId: "room-1",
      now
    }),
    { code: "MINI_GAME_ROOM_HOST_REQUIRED" }
  );
});

test("mini-game lifecycle operation_id replay is idempotent and mismatch is rejected", async () => {
  const harness = createHarness();
  const first = await createRoom(harness);
  const replay = await createRoom(harness);

  assert.equal(replay, first);
  assert.equal(harness.rooms.size, 1);
  assert.equal(harness.events.length, 1);
  assert.equal(harness.commits.length, 1);
  await assert.rejects(
    () => createRoom(harness, { capacity: 2 }),
    { code: "MINI_GAME_ID_INVALID" }
  );
  assert.equal(harness.commits.length, 1);
});

test("mini-game lifecycle allows restricted trust as warning data without blocking participation", async () => {
  const harness = createHarness();
  await createRoom(harness);
  const joined = await joinRoom(harness, "char-restricted", "participant-restricted", "op-join", {
    eligibility: cleanEligibility({ trustLevel: "restricted" })
  });

  assert.equal(joined.participant.trustWarning, "restricted");
  assert.equal(joined.event.payload.trust_warning_category, "restricted");
});
