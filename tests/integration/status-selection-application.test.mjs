import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("status topics route contract returns MVP topics and preset DTOs", () => {
  assert.deepEqual(backend.statusTopicsRoute, {
    method: "GET",
    path: "/api/v1/status-topics",
    auth: "character",
    operationId: false
  });

  const response = backend.buildStatusTopicsResponse();

  assert.equal(response.topics.length, 6);
  assert.deepEqual(response.topics.map((topic) => topic.title), [
    "школа",
    "студенты",
    "тусовочка",
    "увлечения",
    "взаимопомощь",
    "философия"
  ]);
  assert.equal(response.topics.every((topic) => topic.presets.every((preset) => preset.id && preset.text)), true);
  assert.equal(response.topics.some((topic) => "isActive" in topic), false);
});

test("status selection seed SQL upserts required topics and presets", () => {
  const joinedSeed = backend.statusSelectionSeedSql.join("\n");

  assert.match(joinedSeed, /INSERT INTO status_topics/);
  assert.match(joinedSeed, /ON CONFLICT \(key\) DO UPDATE/);
  assert.match(joinedSeed, /INSERT INTO status_presets/);
  assert.match(joinedSeed, /ON CONFLICT \(id\) DO UPDATE/);
  for (const title of ["школа", "студенты", "тусовочка", "увлечения", "взаимопомощь", "философия"]) {
    assert.match(joinedSeed, new RegExp(title));
  }
});

test("select preset status returns status text without mutating character state", () => {
  const preset = backend.mvpStatusPresets[0];
  const result = backend.selectPresetStatus({ presetId: preset.id });

  assert.deepEqual(result, {
    presetId: preset.id,
    topicId: preset.topicId,
    statusText: preset.text
  });
});

test("current status mutation route contract requires character auth and operation id", () => {
  assert.deepEqual(backend.characterStatusRoute, {
    method: "POST",
    path: "/api/v1/characters/me/status",
    auth: "character",
    operationId: true
  });

  const missingActor = backend.handleSetCharacterStatusRequest({
    actor: null,
    body: {
      operation_id: "op-1",
      status_type: "preset",
      preset_id: backend.mvpStatusPresets[0].id
    },
    eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 0 },
    traceId: "trace-status"
  });

  assert.equal(missingActor.status, 401);
  assert.equal(missingActor.body.error.code, "CHARACTER_ACTOR_REQUIRED");
  assert.equal(missingActor.body.trace_id, "trace-status");
});

test("current status mutation saves preset status and emits a safe outbox draft", () => {
  const result = backend.setCharacterCurrentStatus({
    actor: { characterId: "char-1", accountId: "account-1" },
    request: {
      operation_id: "op-preset-1",
      status_type: "preset",
      preset_id: backend.mvpStatusPresets[0].id
    },
    eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 0 },
    currentRevision: 41n,
    occurredAt: new Date("2026-04-28T12:00:00.000Z")
  });

  assert.deepEqual(result.response, {
    character_id: "char-1",
    current_status: {
      type: "preset",
      topic_id: backend.mvpStatusPresets[0].topicId,
      preset_id: backend.mvpStatusPresets[0].id,
      text: backend.mvpStatusPresets[0].text,
      is_custom: false
    },
    custom_status_unlocked: false,
    revision: "42"
  });
  assert.equal(result.outboxEventDraft.eventType, "character.status_updated");
  assert.equal(result.outboxEventDraft.owningSlice, "status-selection");
  assert.equal(result.outboxEventDraft.topicKey, "character:char-1:public");
  assert.equal(JSON.stringify(result.outboxEventDraft.payload).includes("account"), false);
});

test("current status mutation rejects locked custom status with public error code", () => {
  const response = backend.handleSetCharacterStatusRequest({
    actor: { characterId: "char-1" },
    body: {
      operation_id: "op-custom-locked",
      status_type: "custom",
      custom_text: "coffee nearby"
    },
    eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 6 },
    traceId: "trace-custom"
  });

  assert.equal(response.status, 423);
  assert.equal(response.body.error.code, "CUSTOM_STATUS_LOCKED");
  assert.deepEqual(response.body.error.details, {});
});

test("current status mutation accepts custom status with explicit eligibility input", () => {
  const response = backend.handleSetCharacterStatusRequest({
    actor: { characterId: "char-1" },
    body: {
      operation_id: "op-custom-open",
      status_type: "custom",
      custom_text: "coffee nearby"
    },
    eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 7 },
    currentRevision: 9n,
    now: new Date("2026-04-28T12:00:00.000Z")
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.current_status.type, "custom");
  assert.equal(response.body.current_status.text, "coffee nearby");
  assert.equal(response.body.custom_status_unlocked, true);
  assert.equal(response.body.revision, "10");
});

test("current status mutation idempotency replays same payload and rejects mismatch", () => {
  const store = backend.createInMemoryStatusMutationIdempotencyStore();
  const command = {
    actor: { characterId: "char-1" },
    request: {
      operation_id: "op-idempotent",
      status_type: "preset",
      preset_id: backend.mvpStatusPresets[0].id
    },
    eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 0 },
    currentRevision: 1n,
    occurredAt: new Date("2026-04-28T12:00:00.000Z"),
    idempotencyStore: store
  };

  const first = backend.setCharacterCurrentStatus(command);
  const replay = backend.setCharacterCurrentStatus(command);

  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.deepEqual(replay.response, first.response);

  assert.throws(
    () => backend.setCharacterCurrentStatus({
      ...command,
      request: {
        operation_id: "op-idempotent",
        status_type: "preset",
        preset_id: backend.mvpStatusPresets[1].id
      }
    }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("current status mutation replays prior locked custom result after eligibility changes", () => {
  const store = backend.createInMemoryStatusMutationIdempotencyStore();
  const body = {
    operation_id: "op-custom-locked-retry",
    status_type: "custom",
    custom_text: "coffee nearby"
  };

  const first = backend.handleSetCharacterStatusRequest({
    actor: { characterId: "char-locked" },
    body,
    eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 6 },
    traceId: "trace-locked-first",
    idempotencyStore: store
  });
  const replay = backend.handleSetCharacterStatusRequest({
    actor: { characterId: "char-locked" },
    body,
    eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 7 },
    traceId: "trace-locked-replay",
    idempotencyStore: store
  });

  assert.equal(first.status, 423);
  assert.equal(first.body.error.code, "CUSTOM_STATUS_LOCKED");
  assert.equal(replay.status, 423);
  assert.equal(replay.body.error.code, "CUSTOM_STATUS_LOCKED");

  const mismatch = backend.handleSetCharacterStatusRequest({
    actor: { characterId: "char-locked" },
    body: {
      ...body,
      custom_text: "tea nearby"
    },
    eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 7 },
    traceId: "trace-locked-mismatch",
    idempotencyStore: store
  });

  assert.equal(mismatch.status, 409);
  assert.equal(mismatch.body.error.code, "IDEMPOTENCY_MISMATCH");
});

test("current status mutation replays prior success after eligibility changes", () => {
  const store = backend.createInMemoryStatusMutationIdempotencyStore();
  const command = {
    actor: { characterId: "char-success" },
    request: {
      operation_id: "op-custom-success-retry",
      status_type: "custom",
      custom_text: "coffee nearby"
    },
    eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 7 },
    currentRevision: 9n,
    occurredAt: new Date("2026-04-28T12:00:00.000Z"),
    idempotencyStore: store
  };

  const first = backend.setCharacterCurrentStatus(command);
  const replay = backend.setCharacterCurrentStatus({
    ...command,
    eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 0 },
    currentRevision: 99n
  });

  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.deepEqual(replay.response, first.response);

  assert.throws(
    () =>
      backend.setCharacterCurrentStatus({
        ...command,
        request: {
          ...command.request,
          custom_text: "tea nearby"
        },
        eligibility: { hasActiveFamilyMembership: false, establishedFriendsCount: 7 }
      }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});
