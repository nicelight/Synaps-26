import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const capturedAt = new Date("2026-04-28T10:00:00.000Z");

function evidence(latitude, longitude, evidenceKind = "verified") {
  return {
    evidenceKind,
    location: {
      point: { latitude, longitude },
      capturedAt,
      accuracyMeters: 10
    },
    locationState: "clean",
    canAuthorizeExactActions: true
  };
}

function repository({ activeWhisperParticipants = [], publicGladeParticipants = [] } = {}) {
  return {
    findActiveWhisperByParticipant: (characterId) => activeWhisperParticipants.includes(characterId)
      ? backend.createWhisperChatSummary({ whisperId: "existing", requesterCharacterId: characterId, targetCharacterId: "other" })
      : null,
    isParticipatingInPublicGladeChat: (characterId) => publicGladeParticipants.includes(characterId)
  };
}

test("start whisper returns active two-participant summary when participants are eligible", async () => {
  const result = await backend.startWhisper({
    whisperId: "whisper-1",
    requesterCharacterId: "requester",
    targetCharacterId: "target",
    requesterLocationEvidence: evidence(55.751244, 37.618423),
    targetLocationEvidence: evidence(55.751244, 37.6189),
    repository: repository()
  });

  assert.equal(result.whisper.whisperId, "whisper-1");
  assert.deepEqual(result.whisper.participantCharacterIds, ["requester", "target"]);
  assert.equal(result.whisper.state, "active");
  assert.equal(result.distanceMeters <= backend.gladeRadiusMeters, true);
});

test("start whisper rejects a second active whisper with stable error", async () => {
  await assert.rejects(
    () => backend.startWhisper({
      whisperId: "whisper-2",
      requesterCharacterId: "requester",
      targetCharacterId: "target",
      requesterLocationEvidence: evidence(55.751244, 37.618423),
      targetLocationEvidence: evidence(55.751244, 37.6189),
      repository: repository({ activeWhisperParticipants: ["target"] })
    }),
    { code: "WHISPER_ALREADY_ACTIVE" }
  );
});

test("start whisper rejects public glade chat participation before creating whisper", async () => {
  await assert.rejects(
    () => backend.startWhisper({
      whisperId: "whisper-3",
      requesterCharacterId: "requester",
      targetCharacterId: "target",
      requesterLocationEvidence: evidence(55.751244, 37.618423),
      targetLocationEvidence: evidence(55.751244, 37.6189),
      repository: repository({ publicGladeParticipants: ["requester"] })
    }),
    { code: "WHISPER_PUBLIC_GLADE_CHAT_ACTIVE" }
  );
});

test("start whisper rejects display-location-only target evidence", async () => {
  await assert.rejects(
    () => backend.startWhisper({
      whisperId: "whisper-4",
      requesterCharacterId: "requester",
      targetCharacterId: "target",
      requesterLocationEvidence: evidence(55.751244, 37.618423),
      targetLocationEvidence: evidence(55.751244, 37.6189, "display"),
      repository: repository()
    }),
    { code: "WHISPER_TARGET_NOT_IN_GLADE" }
  );
});
