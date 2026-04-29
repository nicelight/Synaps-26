import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const now = new Date("2026-04-28T10:00:00.000Z");
const forbiddenFoundationFields = ["reward", "dataset", "score", "inventory", "gameplayState"];

test("mini-game foundation accepts definitions, rooms, participants and sessions", () => {
  const definition = backend.createMiniGameDefinition({
    id: "definition-1",
    key: "local_quiz",
    name: "Local Quiz",
    minParticipants: 2,
    maxParticipants: 6,
    requiresSocialSpot: true,
    active: true
  });
  const room = backend.createMiniGameRoom({
    id: "room-1",
    definitionId: definition.id,
    hostCharacterId: "character-1",
    state: "waiting",
    capacity: definition.maxParticipants,
    spotId: "spot-1",
    createdAt: now,
    expiresAt: new Date("2026-04-28T10:10:00.000Z")
  });
  const participant = backend.createMiniGameParticipant({
    id: "participant-1",
    roomId: room.id,
    characterId: "character-2",
    state: "joined",
    trustWarning: "restricted",
    joinedAt: now
  });
  const session = backend.createMiniGameSession({
    id: "session-1",
    roomId: room.id,
    definitionId: definition.id,
    state: "active",
    startedAt: now
  });

  assert.equal(definition.key, "local_quiz");
  assert.equal(room.state, "waiting");
  assert.equal(participant.trustWarning, "restricted");
  assert.equal(session.state, "active");
});

test("mini-game foundation rejects invalid identity, participant limits and states", () => {
  assert.throws(
    () => backend.createMiniGameDefinition({
      id: "definition-1",
      key: "x",
      name: "Local Quiz",
      minParticipants: 2,
      maxParticipants: 6,
      requiresSocialSpot: false,
      active: true
    }),
    { code: "MINI_GAME_KEY_INVALID" }
  );
  assert.throws(
    () => backend.createMiniGameDefinition({
      id: "definition-1",
      key: "local_quiz",
      name: "Local Quiz",
      minParticipants: 7,
      maxParticipants: 6,
      requiresSocialSpot: false,
      active: true
    }),
    { code: "MINI_GAME_PARTICIPANT_LIMIT_INVALID" }
  );
  assert.throws(
    () => backend.createMiniGameRoom({
      id: "room-1",
      definitionId: "definition-1",
      hostCharacterId: "character-1",
      state: "finished",
      capacity: 4,
      createdAt: now
    }),
    { code: "MINI_GAME_ROOM_STATE_INVALID" }
  );
  assert.throws(
    () => backend.createMiniGameParticipant({
      id: "participant-1",
      roomId: "room-1",
      characterId: "character-1",
      state: "joined",
      trustWarning: "blocked",
      joinedAt: now
    }),
    { code: "MINI_GAME_TRUST_WARNING_INVALID" }
  );
});

test("mini-game foundation models do not expose gameplay or reward fields", () => {
  const definition = backend.createMiniGameDefinition({
    id: "definition-1",
    key: "local_quiz",
    name: "Local Quiz",
    minParticipants: 2,
    maxParticipants: 6,
    requiresSocialSpot: false,
    active: true
  });
  const leakedKeys = [
    ...Object.keys(definition),
    ...Object.keys(backend.createMiniGameRoom({
      id: "room-1",
      definitionId: "definition-1",
      hostCharacterId: "character-1",
      state: "waiting",
      capacity: 4,
      createdAt: now
    })),
    ...Object.keys(backend.createMiniGameParticipant({
      id: "participant-1",
      roomId: "room-1",
      characterId: "character-1",
      state: "joined",
      trustWarning: "none",
      joinedAt: now
    })),
    ...Object.keys(backend.createMiniGameSession({
      id: "session-1",
      roomId: "room-1",
      definitionId: "definition-1",
      state: "active",
      startedAt: now
    }))
  ];

  assert.equal(leakedKeys.some((key) => /gameplay|reward|resource|inventory|dataset|score|result/i.test(key)), false);
});

test("mini-game foundation factories strip forbidden runtime input fields", () => {
  const definition = backend.createMiniGameDefinition({
    id: "definition-1",
    key: "local_quiz",
    name: "Local Quiz",
    minParticipants: 2,
    maxParticipants: 6,
    requiresSocialSpot: false,
    active: true,
    reward: { coins: 10 },
    dataset: "training-set",
    score: 9001,
    inventory: ["item-1"],
    gameplayState: "resolved"
  });
  const room = backend.createMiniGameRoom({
    id: "room-1",
    definitionId: "definition-1",
    hostCharacterId: "character-1",
    state: "waiting",
    capacity: 4,
    createdAt: now,
    reward: { coins: 10 },
    dataset: "training-set",
    score: 9001,
    inventory: ["item-1"],
    gameplayState: "resolved"
  });
  const participant = backend.createMiniGameParticipant({
    id: "participant-1",
    roomId: "room-1",
    characterId: "character-1",
    state: "joined",
    trustWarning: "none",
    joinedAt: now,
    reward: { coins: 10 },
    dataset: "training-set",
    score: 9001,
    inventory: ["item-1"],
    gameplayState: "resolved"
  });
  const session = backend.createMiniGameSession({
    id: "session-1",
    roomId: "room-1",
    definitionId: "definition-1",
    state: "active",
    startedAt: now,
    reward: { coins: 10 },
    dataset: "training-set",
    score: 9001,
    inventory: ["item-1"],
    gameplayState: "resolved"
  });

  for (const model of [definition, room, participant, session]) {
    for (const field of forbiddenFoundationFields) {
      assert.equal(Object.hasOwn(model, field), false, `${field} must not pass through foundation factories`);
    }
  }
});
