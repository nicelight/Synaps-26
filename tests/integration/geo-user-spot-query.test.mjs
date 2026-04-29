import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const viewer = {
  viewerCharacterId: "char-viewer",
  locationState: "clean",
  verifiedLocation: {
    point: { latitude: 55.7501, longitude: 37.6101 },
    capturedAt: new Date("2026-04-28T10:00:00.000Z"),
    accuracyMeters: 15
  },
  canAuthorizeExactActions: true
};

const spots = [
  {
    spotId: "social-near",
    name: "Social Yard",
    description: "Meet people here.",
    spotKind: "social",
    shortCode: "SOC",
    state: "active",
    center: { latitude: 55.75, longitude: 37.61 },
    radiusMeters: 20,
    mvpOptions: ["join_social_spot"],
    revision: 7n
  },
  {
    spotId: "trash-far",
    name: "Trash Bin",
    description: "мусор выбрасывать сюда",
    spotKind: "trash",
    shortCode: "TRS",
    state: "active",
    center: { latitude: 55.76, longitude: 37.62 },
    radiusMeters: 10
  },
  {
    spotId: "other-hidden",
    name: "Hidden Future Spot",
    description: "Not MVP.",
    spotKind: "other",
    shortCode: "OTH",
    state: "active",
    center: { latitude: 55.751, longitude: 37.611 },
    radiusMeters: 10
  },
  {
    spotId: "disabled-hidden",
    name: "Disabled Spot",
    description: "Inactive.",
    spotKind: "social",
    shortCode: "DIS",
    state: "disabled",
    center: { latitude: 55.752, longitude: 37.612 },
    radiusMeters: 10
  }
];

const repository = backend.createInMemoryUserSpotsReadRepository(spots);
const bbox = { west: 37.6, south: 55.7, east: 37.7, north: 55.8 };

test("user spot query returns only active social and trash spots", async () => {
  const response = await backend.queryUserSpots({ viewer, bbox, repository });

  assert.deepEqual(response.spots.map((spot) => spot.spot_id), ["social-near", "trash-far"]);
  assert.equal(response.returned, 2);
  assert.equal(response.spots[0].kind, "social");
  assert.equal(response.spots[1].kind, "trash");
});

test("spot details are distance-dependent and require verified location for nearby options", async () => {
  const nearby = await backend.getUserSpotDetails({ viewer, spotId: "social-near", repository });
  assert.equal(nearby.spot.detail_level, "nearby");
  assert.deepEqual(nearby.spot.mvp_options, ["join_social_spot"]);

  const far = await backend.getUserSpotDetails({ viewer, spotId: "trash-far", repository });
  assert.equal(far.spot.detail_level, "far");
  assert.equal(Object.hasOwn(far.spot, "mvp_options"), false);

  const noVerifiedLocation = await backend.getUserSpotDetails({
    viewer: { viewerCharacterId: "char-viewer" },
    spotId: "social-near",
    repository
  });
  assert.equal(noVerifiedLocation.spot.detail_level, "far");
  assert.equal(Object.hasOwn(noVerifiedLocation.spot, "mvp_options"), false);
});

test("nearby spot details account for circular spot radius", async () => {
  const circularSpots = [
    {
      spotId: "inside-large-radius",
      name: "Large Circle",
      description: "Viewer is inside the spot circle.",
      spotKind: "social",
      shortCode: "LAR",
      state: "active",
      center: { latitude: 55.7512, longitude: 37.6101 },
      radiusMeters: 150,
      mvpOptions: ["inside_circle"]
    },
    {
      spotId: "near-boundary",
      name: "Near Boundary",
      description: "Viewer is close to the spot boundary.",
      spotKind: "social",
      shortCode: "NBR",
      state: "active",
      center: { latitude: 55.751, longitude: 37.6101 },
      radiusMeters: 60,
      mvpOptions: ["near_boundary"]
    },
    {
      spotId: "far-outside-boundary",
      name: "Far Outside Boundary",
      description: "Viewer is too far from the spot boundary.",
      spotKind: "social",
      shortCode: "FOB",
      state: "active",
      center: { latitude: 55.7518, longitude: 37.6101 },
      radiusMeters: 60,
      mvpOptions: ["should_not_leak"]
    }
  ];
  const circularRepository = backend.createInMemoryUserSpotsReadRepository(circularSpots);

  const inside = await backend.getUserSpotDetails({ viewer, spotId: "inside-large-radius", repository: circularRepository });
  assert.equal(inside.spot.detail_level, "nearby");
  assert.deepEqual(inside.spot.mvp_options, ["inside_circle"]);

  const nearBoundary = await backend.getUserSpotDetails({ viewer, spotId: "near-boundary", repository: circularRepository });
  assert.equal(nearBoundary.spot.detail_level, "nearby");
  assert.deepEqual(nearBoundary.spot.mvp_options, ["near_boundary"]);

  const farOutside = await backend.getUserSpotDetails({ viewer, spotId: "far-outside-boundary", repository: circularRepository });
  assert.equal(farOutside.spot.detail_level, "far");
  assert.equal(Object.hasOwn(farOutside.spot, "mvp_options"), false);
});

test("spot nearby options require clean exact-action location evidence", async () => {
  const displayOnly = await backend.getUserSpotDetails({
    viewer: {
      viewerCharacterId: "char-viewer",
      displayLocation: viewer.verifiedLocation
    },
    spotId: "social-near",
    repository
  });
  assert.equal(displayOnly.spot.detail_level, "far");
  assert.equal(Object.hasOwn(displayOnly.spot, "mvp_options"), false);

  const staleEvidence = await backend.getUserSpotDetails({
    viewer: {
      ...viewer,
      locationState: "stale",
      canAuthorizeExactActions: false
    },
    spotId: "social-near",
    repository
  });
  assert.equal(staleEvidence.spot.detail_level, "far");
  assert.equal(Object.hasOwn(staleEvidence.spot, "mvp_options"), false);

  const suspiciousEvidence = await backend.getUserSpotDetails({
    viewer: {
      ...viewer,
      locationState: "suspicious",
      canAuthorizeExactActions: false
    },
    spotId: "social-near",
    repository
  });
  assert.equal(suspiciousEvidence.spot.detail_level, "far");
  assert.equal(Object.hasOwn(suspiciousEvidence.spot, "mvp_options"), false);
});

test("spot presentation requires authorized viewer context and returns API error envelope", async () => {
  const unauthorized = await backend.handleUserSpotsRequest({
    viewer: null,
    query: { bbox },
    repository,
    traceId: "trace-1"
  });

  assert.equal(unauthorized.status, 401);
  assert.deepEqual(unauthorized.body, {
    error: {
      code: "SPOT_VIEWER_REQUIRED",
      message: "Authorized viewer context is required.",
      details: {}
    },
    trace_id: "trace-1"
  });

  const ok = await backend.handleUserSpotsRequest({ viewer, query: { bbox: "37.6,55.7,37.7,55.8" }, repository });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.returned, 2);
});
