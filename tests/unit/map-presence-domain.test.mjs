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

function report(overrides = {}) {
  const capturedAt = new Date("2026-04-28T10:00:00.000Z");
  return {
    point: { latitude: 55.751244, longitude: 37.618423 },
    capturedAt,
    receivedAt: new Date("2026-04-28T10:00:05.000Z"),
    accuracyMeters: 12,
    source: "active",
    geoConsentGranted: true,
    ...overrides
  };
}

test("clean fresh and accurate report updates display and verified location", () => {
  const decision = backend.decideLocationReport(report(), policy);

  assert.equal(decision.locationState, "clean");
  assert.equal(decision.exactActionsAuthorized, true);
  assert.deepEqual(decision.reasons, []);
  assert.deepEqual(decision.displayLocation.point, { latitude: 55.751244, longitude: 37.618423 });
  assert.deepEqual(decision.verifiedLocation.point, { latitude: 55.751244, longitude: 37.618423 });
});

test("stale report preserves previous display and blocks verified exact actions", () => {
  const previous = {
    point: { latitude: 55.751244, longitude: 37.618423 },
    capturedAt: new Date("2026-04-28T09:59:50.000Z"),
    accuracyMeters: 10,
    locationState: "clean"
  };
  const decision = backend.decideLocationReport(report({
    receivedAt: new Date("2026-04-28T10:01:00.001Z"),
    previous
  }), policy);

  assert.equal(decision.locationState, "stale");
  assert.deepEqual(decision.displayLocation.point, previous.point);
  assert.equal(decision.verifiedLocation, null);
  assert.equal(decision.exactActionsAuthorized, false);
  assert.deepEqual(decision.reasons, ["stale"]);
});

test("stale report without previous display does not publish stale display", () => {
  const decision = backend.decideLocationReport(report({
    receivedAt: new Date("2026-04-28T10:01:00.001Z")
  }), policy);

  assert.equal(decision.locationState, "stale");
  assert.equal(decision.displayLocation, null);
  assert.equal(decision.verifiedLocation, null);
  assert.equal(decision.exactActionsAuthorized, false);
});

test("low accuracy report is suspicious and cannot authorize exact actions", () => {
  const decision = backend.decideLocationReport(report({ accuracyMeters: 51 }), policy);

  assert.equal(decision.locationState, "suspicious");
  assert.notEqual(decision.displayLocation, null);
  assert.equal(decision.verifiedLocation, null);
  assert.equal(decision.exactActionsAuthorized, false);
  assert.deepEqual(decision.reasons, ["accuracy_low"]);
});

test("impossible speed report is suspicious while still updating display", () => {
  const decision = backend.decideLocationReport(report({
    capturedAt: new Date("2026-04-28T10:00:10.000Z"),
    receivedAt: new Date("2026-04-28T10:00:10.000Z"),
    previous: {
      point: { latitude: 55.751244, longitude: 37.618423 },
      capturedAt: new Date("2026-04-28T10:00:00.000Z"),
      accuracyMeters: 10,
      locationState: "clean"
    },
    point: { latitude: 55.761244, longitude: 37.618423 }
  }), policy);

  assert.equal(decision.locationState, "suspicious");
  assert.equal(decision.displayLocation.point.latitude, 55.761244);
  assert.equal(decision.verifiedLocation, null);
  assert.equal(decision.exactActionsAuthorized, false);
  assert.deepEqual(decision.reasons, ["impossible_speed"]);
});

test("geo consent denial clears display and verified location", () => {
  const decision = backend.decideLocationReport(report({ geoConsentGranted: false }), policy);

  assert.equal(decision.locationState, "denied");
  assert.equal(decision.displayLocation, null);
  assert.equal(decision.verifiedLocation, null);
  assert.equal(decision.exactActionsAuthorized, false);
  assert.deepEqual(decision.reasons, ["geo_consent_denied"]);
});

test("clean fresh report recovers verified eligibility after previous suspicious state", () => {
  const decision = backend.decideLocationReport(report({
    previous: {
      point: { latitude: 55.751244, longitude: 37.618423 },
      capturedAt: new Date("2026-04-28T09:59:55.000Z"),
      accuracyMeters: 250,
      locationState: "suspicious"
    }
  }), policy);

  assert.equal(decision.locationState, "clean");
  assert.equal(decision.exactActionsAuthorized, true);
  assert.notEqual(decision.verifiedLocation, null);
  assert.deepEqual(decision.reasons, []);
});

test("exact action authorization requires clean fresh verified location", () => {
  const decision = backend.decideLocationReport(report(), policy);

  assert.equal(backend.canAuthorizeExactAction({
    locationState: decision.locationState,
    verifiedLocation: decision.verifiedLocation,
    now: new Date("2026-04-28T10:00:20.000Z"),
    policy
  }), true);
  assert.equal(backend.canAuthorizeExactAction({
    locationState: "suspicious",
    verifiedLocation: decision.verifiedLocation,
    now: new Date("2026-04-28T10:00:20.000Z"),
    policy
  }), false);
  assert.equal(backend.canAuthorizeExactAction({
    locationState: "clean",
    verifiedLocation: decision.verifiedLocation,
    now: new Date("2026-04-28T10:01:00.001Z"),
    policy
  }), false);
});

test("presence settings apply defaults and validate allowed ranges", () => {
  assert.deepEqual(backend.createCharacterPresenceSettings(), {
    activeLocationIntervalSeconds: 10,
    backgroundLocationTargetSeconds: 300,
    offlineMarkerVisibilityMinutes: 5
  });

  assert.deepEqual(backend.createCharacterPresenceSettings({
    activeLocationIntervalSeconds: 3,
    offlineMarkerVisibilityMinutes: 60
  }), {
    activeLocationIntervalSeconds: 3,
    backgroundLocationTargetSeconds: 300,
    offlineMarkerVisibilityMinutes: 60
  });
});

test("presence settings reject unsupported intervals and offline visibility", () => {
  for (const activeLocationIntervalSeconds of [1, 4, 20]) {
    assert.throws(
      () => backend.createCharacterPresenceSettings({ activeLocationIntervalSeconds }),
      { code: "ACTIVE_LOCATION_INTERVAL_INVALID" }
    );
  }

  for (const offlineMarkerVisibilityMinutes of [4, 61, 5.5]) {
    assert.throws(
      () => backend.createCharacterPresenceSettings({ offlineMarkerVisibilityMinutes }),
      { code: "OFFLINE_MARKER_VISIBILITY_INVALID" }
    );
  }
});
