import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const policy = {
  maxFreshnessMs: 30_000,
  maxAccuracyMeters: 50,
  maxSpeedMetersPerSecond: 60
};

test("record location report returns display but not verified location for suspicious report", () => {
  const result = backend.recordLocationReport({
    characterId: "char-1",
    point: { latitude: 55.751244, longitude: 37.618423 },
    capturedAt: new Date("2026-04-28T10:00:00.000Z"),
    receivedAt: new Date("2026-04-28T10:00:05.000Z"),
    accuracyMeters: 250,
    source: "active",
    geoConsentGranted: true,
    policy
  });

  assert.equal(result.characterId, "char-1");
  assert.equal(result.decision.locationState, "suspicious");
  assert.notEqual(result.decision.displayLocation, null);
  assert.equal(result.decision.verifiedLocation, null);
  assert.equal(result.exactActionsAuthorized, false);
});

test("record location report authorizes exact actions only for clean verified report", () => {
  const result = backend.recordLocationReport({
    characterId: "char-1",
    point: { latitude: 55.751244, longitude: 37.618423 },
    capturedAt: new Date("2026-04-28T10:00:00.000Z"),
    receivedAt: new Date("2026-04-28T10:00:05.000Z"),
    accuracyMeters: 15,
    source: "forced",
    geoConsentGranted: true,
    policy
  });

  assert.equal(result.decision.locationState, "clean");
  assert.notEqual(result.decision.verifiedLocation, null);
  assert.equal(result.exactActionsAuthorized, true);
});

test("update presence settings keeps existing values when fields are omitted", () => {
  const current = backend.createCharacterPresenceSettings({
    activeLocationIntervalSeconds: 15,
    offlineMarkerVisibilityMinutes: 30
  });
  const result = backend.updatePresenceSettings({
    characterId: "char-1",
    current,
    activeLocationIntervalSeconds: 5
  });

  assert.equal(result.characterId, "char-1");
  assert.deepEqual(result.settings, {
    activeLocationIntervalSeconds: 5,
    backgroundLocationTargetSeconds: 300,
    offlineMarkerVisibilityMinutes: 30
  });
});

test("viewport map hides blocked characters unless they share an existing conversation", async () => {
  const displayLocation = {
    point: { latitude: 55.751244, longitude: 37.618423 },
    capturedAt: new Date("2026-04-28T10:00:00.000Z"),
    accuracyMeters: 20
  };
  const baseCandidate = {
    markerId: "marker-hidden",
    characterId: "char-2",
    displayLocation,
    beamInnerPointColor: "female",
    statusPreviewText: "nearby",
    onlineState: "online",
    lastActiveAt: new Date("2026-04-28T10:00:05.000Z")
  };
  const viewport = { bbox: { west: 37.5, south: 55.7, east: 37.7, north: 55.8 }, zoom: 14 };

  const hidden = await backend.queryViewportCharacters({
    viewer: { viewerCharacterId: "char-1" },
    viewport,
    repository: backend.createInMemoryMapCharactersReadRepository([
      { ...baseCandidate, visibility: { isBlockedByViewer: true } }
    ])
  });
  assert.deepEqual(hidden.characters, []);

  const shared = await backend.queryViewportCharacters({
    viewer: { viewerCharacterId: "char-1" },
    viewport,
    repository: backend.createInMemoryMapCharactersReadRepository([
      { ...baseCandidate, markerId: "marker-shared", visibility: { isBlockedByViewer: true, sharesConversationWithViewer: true } }
    ])
  });
  assert.deepEqual(shared.characters.map((character) => character.character_id), ["char-2"]);
});
