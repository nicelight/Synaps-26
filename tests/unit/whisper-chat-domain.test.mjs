import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const capturedAt = new Date("2026-04-28T10:00:00.000Z");

function snapshot(latitude, longitude, accuracyMeters = 10) {
  return {
    point: { latitude, longitude },
    capturedAt,
    accuracyMeters
  };
}

function evidence(latitude, longitude, evidenceKind = "verified", locationState = "clean", canAuthorizeExactActions = true) {
  return {
    evidenceKind,
    location: snapshot(latitude, longitude),
    locationState,
    canAuthorizeExactActions
  };
}

test("allows starting whisper for two distinct characters inside clean exact-action glade proximity", () => {
  const decision = backend.decideWhisperStart({
    requesterCharacterId: "requester",
    targetCharacterId: "target",
    requesterLocationEvidence: evidence(55.751244, 37.618423),
    targetLocationEvidence: evidence(55.751244, 37.6189)
  });

  assert.equal(decision.canStart, true);
  assert.equal(decision.reason, "eligible");
  assert.equal(decision.distanceMeters <= backend.gladeRadiusMeters, true);
});

test("rejects target outside glade proximity", () => {
  const decision = backend.decideWhisperStart({
    requesterCharacterId: "requester",
    targetCharacterId: "target",
    requesterLocationEvidence: evidence(55.751244, 37.618423),
    targetLocationEvidence: evidence(55.761244, 37.618423)
  });

  assert.equal(decision.canStart, false);
  assert.equal(decision.reason, "target_not_in_glade");
});

test("rejects display or non-clean evidence for whisper exact action eligibility", () => {
  for (const targetLocationEvidence of [
    evidence(55.751244, 37.618423, "display"),
    evidence(55.751244, 37.618423, "verified", "suspicious", true),
    evidence(55.751244, 37.618423, "verified", "clean", false)
  ]) {
    const decision = backend.decideWhisperStart({
      requesterCharacterId: "requester",
      targetCharacterId: "target",
      requesterLocationEvidence: evidence(55.751244, 37.618423),
      targetLocationEvidence
    });

    assert.equal(decision.canStart, false);
    assert.equal(decision.reason, "target_not_in_glade");
  }
});

test("uses stable WHISPER_ALREADY_ACTIVE error for second active whisper", () => {
  const decision = backend.decideWhisperStart({
    requesterCharacterId: "requester",
    targetCharacterId: "target",
    requesterLocationEvidence: evidence(55.751244, 37.618423),
    targetLocationEvidence: evidence(55.751244, 37.6189),
    requesterHasActiveWhisper: true
  });

  assert.equal(decision.canStart, false);
  assert.equal(decision.reason, "already_active");
  assert.throws(() => backend.assertWhisperStartAllowed(decision), { code: "WHISPER_ALREADY_ACTIVE" });
});

test("blocks combining whisper with public glade chat", () => {
  const decision = backend.decideWhisperStart({
    requesterCharacterId: "requester",
    targetCharacterId: "target",
    requesterLocationEvidence: evidence(55.751244, 37.618423),
    targetLocationEvidence: evidence(55.751244, 37.6189),
    targetInPublicGladeChat: true
  });

  assert.equal(decision.canStart, false);
  assert.equal(decision.reason, "public_glade_chat_active");
  assert.throws(() => backend.assertWhisperStartAllowed(decision), { code: "WHISPER_PUBLIC_GLADE_CHAT_ACTIVE" });
});

test("keeps whisper content accessible only to participants by default", () => {
  const whisper = backend.createWhisperChatSummary({
    whisperId: "whisper-1",
    requesterCharacterId: "requester",
    targetCharacterId: "target"
  });

  assert.equal(backend.whisperParticipantCount, 2);
  assert.equal(backend.canAccessWhisperContent({ viewerCharacterId: "requester", whisper }), true);
  assert.equal(backend.canAccessWhisperContent({ viewerCharacterId: "target", whisper }), true);
  assert.equal(backend.canAccessWhisperContent({ viewerCharacterId: "stranger", whisper }), false);
});
