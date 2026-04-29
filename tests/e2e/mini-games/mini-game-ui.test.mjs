import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const frontend = await import(pathToFileURL(path.join(root, "dist/frontend/src/index.js")).href);

test("mini-game room renders self and opponent restricted trust warnings without blocking participation", () => {
  const state = frontend.createMiniGameRoomState({
    definitions: frontend.safeMockMiniGameDefinitions,
    room: frontend.safeMockMiniGameRoom,
    currentCharacterId: "character-me",
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = frontend.renderMiniGameRoomHtml(state);

  assert.equal(state.screen, "mini-game-room");
  assert.equal(state.viewport.mobile, true);
  assert.equal(state.viewport.bottomActionSafeArea, true);
  assert.equal(state.warnings.length, 2);
  assert.deepEqual(state.warnings.map((warning) => warning.scope), ["self", "opponent"]);
  assert.equal(state.warnings.every((warning) => warning.participationAllowed), true);
  assert.match(state.warnings[0].text, /Ваш уровень доверия низкий/);
  assert.match(state.warnings[1].text, /возможно, вы играете с читером/i);
  assert.equal(state.actions.find((action) => action.kind === "start")?.enabled, true);
  assert.equal(state.actions.find((action) => action.kind === "leave")?.enabled, true);
  assert.equal(state.actions.find((action) => action.kind === "cancel")?.enabled, true);
  assert.match(html, /data-testid="mini-game-trust-warning"/);
  assert.match(html, /data-scope="self"/);
  assert.match(html, /data-scope="opponent"/);
  assert.match(html, /data-participation-allowed="true"/);
  assert.match(frontend.miniGameRoomCss, /100svh/);
  assert.match(frontend.miniGameRoomCss, /env\(safe-area-inset-bottom/);
});

test("mini-game room exposes create join start leave cancel lifecycle UI contracts", () => {
  const createState = frontend.createMiniGameRoomState({
    definitions: frontend.safeMockMiniGameDefinitions,
    room: null,
    currentCharacterId: "character-me",
    viewportWidth: 360,
    viewportHeight: 640
  });
  const guestState = frontend.createMiniGameRoomState({
    definitions: frontend.safeMockMiniGameDefinitions,
    room: { ...frontend.safeMockMiniGameRoom, host_character_id: "character-host", participants: frontend.safeMockMiniGameRoom.participants.filter((participant) => participant.character_id !== "character-me"), participant_count: 1 },
    currentCharacterId: "character-me",
    viewportWidth: 360,
    viewportHeight: 640
  });
  const hostState = frontend.createMiniGameRoomState({
    definitions: frontend.safeMockMiniGameDefinitions,
    room: frontend.safeMockMiniGameRoom,
    currentCharacterId: "character-me",
    viewportWidth: 360,
    viewportHeight: 640
  });

  assert.equal(createState.actions.find((action) => action.kind === "create")?.enabled, true);
  assert.equal(guestState.actions.find((action) => action.kind === "join")?.enabled, true);
  assert.equal(hostState.actions.find((action) => action.kind === "start")?.enabled, true);
  assert.equal(hostState.actions.find((action) => action.kind === "leave")?.enabled, true);
  assert.equal(hostState.actions.find((action) => action.kind === "cancel")?.enabled, true);
  for (const action of [...createState.actions, ...guestState.actions, ...hostState.actions]) {
    assert.equal(action.contract.requiresOperationId, true);
  }
  assert.equal(hostState.actions.find((action) => action.kind === "start")?.contract.endpoint, "/api/v1/mini-games/rooms/{room_id}/start");
  assert.deepEqual(hostState.actions.find((action) => action.kind === "start")?.contract.requestFields, ["operation_id", "session_id"]);
  assert.equal(hostState.actions.find((action) => action.kind === "start")?.contract.responseDto, "MiniGameSessionResponse");
  assert.equal(hostState.actions.find((action) => action.kind === "cancel")?.contract.endpoint, "/api/v1/mini-games/sessions/{session_id}/cancel");
  assert.deepEqual(hostState.actions.find((action) => action.kind === "cancel")?.contract.requestFields, ["operation_id"]);
  assert.equal(hostState.actions.find((action) => action.kind === "cancel")?.contract.responseDto, "MiniGameSessionResponse");
});

test("mini-game commands use injected client and never browser geolocation", async () => {
  const calls = [];
  const client = {
    fetchDefinitions: async () => frontend.safeMockMiniGameDefinitions,
    fetchRoom: async () => ({ room: frontend.safeMockMiniGameRoom, revision: "1" }),
    createRoom: async (request) => {
      calls.push(["create", request]);
      return { room: frontend.safeMockMiniGameRoom, revision: "1" };
    },
    joinRoom: async (roomId, request) => {
      calls.push(["join", roomId, request]);
      return { room: frontend.safeMockMiniGameRoom, revision: "2" };
    },
    startRoom: async (roomId, request) => {
      calls.push(["start", roomId, request]);
      return { session: frontend.safeMockMiniGameSession, revision: "3" };
    },
    leaveRoom: async (roomId, request) => {
      calls.push(["leave", roomId, request]);
      return { room: frontend.safeMockMiniGameRoom, revision: "4" };
    },
    cancelSession: async (sessionId, request) => {
      calls.push(["cancel", sessionId, request]);
      return { session: { ...frontend.safeMockMiniGameSession, session_id: sessionId, state: "cancelled" }, revision: "5" };
    }
  };

  await frontend.createMiniGameRoom({ client, operationId: "op-create", definitionId: "definition-1", roomId: "room-1", participantId: "participant-me", capacity: 3 });
  await frontend.joinMiniGameRoom({ client, operationId: "op-join", roomId: "room-1", participantId: "participant-me" });
  const startResponse = await frontend.startMiniGameRoom({ client, operationId: "op-start", roomId: "room-1", sessionId: "session-1" });
  await frontend.leaveMiniGameRoom({ client, operationId: "op-leave", roomId: "room-1" });
  const cancelResponse = await frontend.cancelMiniGameSession({ client, operationId: "op-cancel", sessionId: "session-1" });

  assert.deepEqual(calls, [
    ["create", { operation_id: "op-create", definition_id: "definition-1", room_id: "room-1", participant_id: "participant-me", capacity: 3 }],
    ["join", "room-1", { operation_id: "op-join", participant_id: "participant-me" }],
    ["start", "room-1", { operation_id: "op-start", session_id: "session-1" }],
    ["leave", "room-1", { operation_id: "op-leave" }],
    ["cancel", "session-1", { operation_id: "op-cancel" }]
  ]);
  assert.equal(startResponse.session.session_id, "session-1");
  assert.equal(cancelResponse.session.state, "cancelled");
  const html = frontend.renderMiniGameRoomHtml(frontend.createMiniGameRoomState({
    definitions: frontend.safeMockMiniGameDefinitions,
    room: frontend.safeMockMiniGameRoom,
    currentCharacterId: "character-me",
    viewportWidth: 390,
    viewportHeight: 740
  }));
  assert.equal(html.includes("navigator.geolocation"), false);
});
