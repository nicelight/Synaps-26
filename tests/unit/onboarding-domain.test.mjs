import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("initial character profile applies fallback avatar and wanderer provisional skill state", () => {
  const now = new Date("2026-04-28T10:00:00.000Z");
  const result = backend.createInitialCharacterProfile({
    accountId: "acc-123456",
    characterId: "char-1",
    telegramUsername: null,
    nickname: null,
    gender: "female",
    uploadedAvatarUrl: null,
    geoConsentGranted: true,
    startingStatusRef: "preset:walk",
    now
  });

  assert.equal(result.character.nickname, "wanderer-123456");
  assert.equal(result.character.avatarUrl, "preset:female:wanderer");
  assert.equal(result.character.onboardingCompleted, true);
  assert.deepEqual(result.skillState, {
    characterId: "char-1",
    mainSkillSet: "wanderer",
    currentSkillSet: "wanderer",
    skillSetChoiceState: "provisional"
  });
});

test("onboarding remains incomplete without geo consent or starting status", () => {
  assert.deepEqual(
    backend.evaluateOnboardingState({ gender: "male", geoConsentGranted: false, startingStatusRef: null }),
    { completed: false, missingFields: ["geo_consent", "starting_status"] }
  );
});

test("normal user cannot set bot gender", () => {
  assert.throws(
    () => backend.createInitialCharacterProfile({
      accountId: "acc-1",
      characterId: "char-1",
      nickname: "Helper",
      gender: "bot",
      geoConsentGranted: true,
      startingStatusRef: "preset:walk",
      now: new Date("2026-04-28T10:00:00.000Z")
    }),
    { code: "GENDER_ADMIN_ONLY" }
  );
});

test("nickname rejects unsafe code path html sql and markdown shapes", () => {
  for (const nickname of [
    "<b>neo</b>",
    "../neo",
    "drop table users",
    "**neo**",
    "__neo__",
    "# neo",
    "[neo](https://neo.example)",
    "neo();",
    "https://neo.example"
  ]) {
    assert.throws(() => backend.normalizeNickname(nickname), { code: "NICKNAME_UNSAFE" });
  }
});

test("nickname allows safe Telegram username underscores", () => {
  assert.equal(backend.normalizeNickname("street_wanderer"), "street_wanderer");
  assert.equal(backend.normalizeNickname("two__words"), "two__words");

  const result = backend.createInitialCharacterProfile({
    accountId: "acc-1",
    characterId: "char-1",
    telegramUsername: "street_wanderer",
    nickname: null,
    gender: "male",
    geoConsentGranted: true,
    startingStatusRef: "preset:walk",
    now: new Date("2026-04-28T10:00:00.000Z")
  });

  assert.equal(result.character.nickname, "street_wanderer");
});

test("nickname and gender edits lock after the first day", () => {
  assert.doesNotThrow(() => backend.assertProfileFieldEditable(
    new Date("2026-04-28T10:00:00.000Z"),
    new Date("2026-04-29T10:00:00.000Z")
  ));
  assert.throws(
    () => backend.assertProfileFieldEditable(
      new Date("2026-04-28T10:00:00.000Z"),
      new Date("2026-04-29T10:00:00.001Z")
    ),
    { code: "PROFILE_FIELD_LOCKED" }
  );
});
