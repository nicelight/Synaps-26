import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

function onboardingCommand(overrides = {}) {
  return {
    operationId: "op-base",
    accountId: "00000000-0000-0000-0000-000000000001",
    characterId: "00000000-0000-0000-0000-000000000101",
    telegramUserId: "tg-42",
    telegramUsername: "street_wanderer",
    nickname: "Street Wanderer",
    gender: "male",
    uploadedAvatarUrl: "https://cdn.example/avatar.png",
    geoConsentGranted: true,
    startingStatusRef: "preset:meet",
    actorCanSetSystemGender: false,
    now: new Date("2026-04-28T10:00:00.000Z"),
    ...overrides
  };
}

test("account character onboarding creates separate account and character drafts", () => {
  const store = backend.createInMemoryAccountCharacterIdempotencyStore();
  const result = backend.createAccountCharacterOnboarding(onboardingCommand({ operationId: "op-001" }), store);

  assert.equal(result.account.id, "00000000-0000-0000-0000-000000000001");
  assert.equal(result.character.accountId, result.account.id);
  assert.notEqual(result.character.id, result.account.id);
  assert.equal(result.character.onboardingCompleted, true);
  assert.equal(result.operationLog.operationType, "account_character_onboarding.create");
  assert.equal(result.operationLog.operationId, "op-001");
});

test("onboarding creation requires operation_id", () => {
  assert.throws(
    () => backend.createAccountCharacterOnboarding(onboardingCommand({ operationId: " " })),
    { code: "OPERATION_ID_REQUIRED" }
  );
});

test("character created outbox payload follows character event allowlist", () => {
  const store = backend.createInMemoryAccountCharacterIdempotencyStore();
  const result = backend.createAccountCharacterOnboarding(onboardingCommand({
    operationId: "op-002",
    accountId: "acc-2",
    characterId: "char-2",
    telegramUserId: "tg-43",
    nickname: "Safe Name",
    gender: "female"
  }), store);

  assert.equal(result.outboxEvent.eventType, "character.created");
  assert.deepEqual(Object.keys(result.outboxEvent.payload).sort(), [
    "avatar_url",
    "character_id",
    "nickname",
    "occurred_at",
    "revision"
  ]);
  assert.equal(JSON.stringify(result.outboxEvent).includes("telegram"), false);
  assert.equal(JSON.stringify(result.outboxEvent).includes("verified_location"), false);
});

test("onboarding creation replays same operation_id and payload", () => {
  const store = backend.createInMemoryAccountCharacterIdempotencyStore();
  const first = backend.createAccountCharacterOnboarding(onboardingCommand({ operationId: "op-replay" }), store);
  const replay = backend.createAccountCharacterOnboarding(onboardingCommand({
    operationId: "op-replay",
    now: new Date("2026-04-28T11:00:00.000Z")
  }), store);

  assert.equal(replay, first);
  assert.equal(replay.outboxEvent.payload.occurred_at, "2026-04-28T10:00:00.000Z");
});

test("onboarding creation rejects same operation_id with divergent create intent", () => {
  const store = backend.createInMemoryAccountCharacterIdempotencyStore();
  backend.createAccountCharacterOnboarding(onboardingCommand({ operationId: "op-mismatch" }), store);

  for (const divergentInput of [
    { characterId: "00000000-0000-0000-0000-000000000102" },
    { uploadedAvatarUrl: "https://cdn.example/other.png" },
    { actorCanSetSystemGender: true },
    { startingStatusRef: "preset:coffee" }
  ]) {
    assert.throws(
      () => backend.createAccountCharacterOnboarding(onboardingCommand({
        operationId: "op-mismatch",
        ...divergentInput
      }), store),
      { code: "IDEMPOTENCY_MISMATCH" }
    );
  }
});

test("onboarding request hash covers all material create inputs", () => {
  const baseStore = backend.createInMemoryAccountCharacterIdempotencyStore();
  const base = backend.createAccountCharacterOnboarding(onboardingCommand({ operationId: "op-hash-base" }), baseStore);

  for (const divergentInput of [
    { accountId: "00000000-0000-0000-0000-000000000002" },
    { characterId: "00000000-0000-0000-0000-000000000102" },
    { telegramUserId: "tg-99" },
    { telegramUsername: "other_wanderer" },
    { nickname: "Other Wanderer" },
    { gender: "female" },
    { uploadedAvatarUrl: "https://cdn.example/other.png" },
    { geoConsentGranted: false },
    { startingStatusRef: "preset:coffee" },
    { actorCanSetSystemGender: true }
  ]) {
    const store = backend.createInMemoryAccountCharacterIdempotencyStore();
    const result = backend.createAccountCharacterOnboarding(onboardingCommand({
      operationId: `op-hash-${Object.keys(divergentInput)[0]}`,
      ...divergentInput
    }), store);

    assert.notEqual(result.operationLog.requestHash, base.operationLog.requestHash);
  }
});
