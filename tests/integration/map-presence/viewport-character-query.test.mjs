import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const viewport = {
  bbox: { west: 37.5, south: 55.7, east: 37.8, north: 55.9 },
  zoom: 14,
  limit: 30
};

function candidate(id, overrides = {}) {
  return {
    characterId: `char-${id}`,
    markerId: `marker-${id}`,
    displayLocation: {
      point: { latitude: 55.75 + Number(id) / 10_000, longitude: 37.62 + Number(id) / 10_000 },
      capturedAt: new Date("2026-04-28T10:00:00.000Z"),
      accuracyMeters: 12
    },
    verifiedLocation: {
      point: { latitude: 55.750001, longitude: 37.620001 },
      capturedAt: new Date("2026-04-28T10:00:00.000Z"),
      accuracyMeters: 3
    },
    beamInnerPointColor: "male",
    statusPreviewText: `status-${id}`,
    onlineState: "offline",
    lastActiveAt: new Date(`2026-04-28T09:${String(id).padStart(2, "0")}:00.000Z`),
    revision: BigInt(id),
    visibility: {},
    ...overrides
  };
}

test("map characters route requires an explicit authorized viewer context", async () => {
  assert.deepEqual(backend.mapCharactersRoute, {
    method: "GET",
    path: "/api/v1/map/characters",
    auth: "character",
    operationId: false
  });

  const result = await backend.handleMapCharactersRequest({
    query: { bbox: "37.5,55.7,37.8,55.9", zoom: "14", limit: "30" },
    repository: backend.createInMemoryMapCharactersReadRepository([]),
    traceId: "trace-map"
  });

  assert.equal(result.status, 401);
  assert.equal(result.body.error.code, "MAP_VIEWER_REQUIRED");
  assert.equal(result.body.trace_id, "trace-map");
});

test("viewport character query caps results at 30 markers", async () => {
  const repository = backend.createInMemoryMapCharactersReadRepository(
    Array.from({ length: 35 }, (_, index) => candidate(index + 1))
  );

  const response = await backend.queryViewportCharacters({
    viewer: { viewerCharacterId: "viewer-1" },
    viewport: { ...viewport, limit: 99 },
    repository
  });

  assert.equal(response.limit, 30);
  assert.equal(response.returned, 30);
  assert.equal(response.characters.length, 30);
});

test("viewport ordering prefers glade then online then nearest then recent active", async () => {
  const candidates = [
    candidate(1, {
      displayLocation: { point: { latitude: 55.7001, longitude: 37.5001 }, capturedAt: new Date("2026-04-28T10:00:00.000Z"), accuracyMeters: 20 },
      onlineState: "offline",
      visibility: { isInViewerGlade: false }
    }),
    candidate(2, {
      displayLocation: { point: { latitude: 55.899, longitude: 37.799 }, capturedAt: new Date("2026-04-28T10:00:00.000Z"), accuracyMeters: 20 },
      onlineState: "online",
      visibility: { isInViewerGlade: false }
    }),
    candidate(3, {
      displayLocation: { point: { latitude: 55.899, longitude: 37.799 }, capturedAt: new Date("2026-04-28T10:00:00.000Z"), accuracyMeters: 20 },
      onlineState: "offline",
      visibility: { isInViewerGlade: true }
    }),
    candidate(4, {
      displayLocation: { point: { latitude: 55.8001, longitude: 37.6501 }, capturedAt: new Date("2026-04-28T10:00:00.000Z"), accuracyMeters: 20 },
      onlineState: "online",
      visibility: { isInViewerGlade: false }
    }),
    candidate(5, {
      displayLocation: { point: { latitude: 55.7002, longitude: 37.5002 }, capturedAt: new Date("2026-04-28T10:00:00.000Z"), accuracyMeters: 20 },
      onlineState: "offline",
      lastActiveAt: new Date("2026-04-28T10:02:00.000Z"),
      visibility: { isInViewerGlade: false }
    })
  ];

  const response = await backend.queryViewportCharacters({
    viewer: { viewerCharacterId: "viewer-1" },
    viewport: { ...viewport, limit: 5 },
    repository: backend.createInMemoryMapCharactersReadRepository(candidates)
  });

  assert.deepEqual(response.characters.map((item) => item.character_id), ["char-3", "char-4", "char-2", "char-5", "char-1"]);
});

test("viewport character query filters invisible and blocked candidates through explicit hooks", async () => {
  const response = await backend.queryViewportCharacters({
    viewer: { viewerCharacterId: "viewer-1" },
    viewport,
    repository: backend.createInMemoryMapCharactersReadRepository([
      candidate(1, { visibility: { isInvisible: true } }),
      candidate(2, { visibility: { isBlockedByViewer: true } }),
      candidate(3, { visibility: { hasBlockedViewer: true } }),
      candidate(4)
    ])
  });

  assert.deepEqual(response.characters.map((item) => item.character_id), ["char-4"]);

  const elevatedResponse = await backend.queryViewportCharacters({
    viewer: { viewerCharacterId: "viewer-1", canViewInvisibleCharacters: true },
    viewport,
    repository: backend.createInMemoryMapCharactersReadRepository([
      candidate(1, { visibility: { isInvisible: true } })
    ])
  });

  assert.deepEqual(elevatedResponse.characters.map((item) => item.character_id), ["char-1"]);
});

test("map character response exposes beams and status previews only with redacted display location", async () => {
  const rawDisplayPoint = { latitude: 55.751244, longitude: 37.618423 };
  const response = await backend.queryViewportCharacters({
    viewer: { viewerCharacterId: "viewer-1" },
    viewport,
    repository: backend.createInMemoryMapCharactersReadRepository([
      candidate(1, {
        displayLocation: {
          point: rawDisplayPoint,
          capturedAt: new Date("2026-04-28T10:00:00.000Z"),
          accuracyMeters: 12
        },
        beamInnerPointColor: "female",
        statusPreviewText: "ищу компанию"
      })
    ])
  });

  const marker = response.characters[0];
  assert.deepEqual(Object.keys(marker).sort(), [
    "beam",
    "character_id",
    "display_location",
    "display_precision_meters",
    "marker_id",
    "revision",
    "status_preview"
  ]);
  assert.deepEqual(marker.beam, { inner_point_color: "female" });
  assert.deepEqual(marker.status_preview, { text: "ищу компанию" });
  assert.equal(marker.display_precision_meters, 50);
  assert.notDeepEqual(marker.display_location, { lat: rawDisplayPoint.latitude, lon: rawDisplayPoint.longitude });
  assert.equal(JSON.stringify(response).includes("verified"), false);
  assert.equal(JSON.stringify(response).includes("accuracyMeters"), false);
});

test("map characters handler parses EndpointMap query shape", async () => {
  const result = await backend.handleMapCharactersRequest({
    viewer: { viewerCharacterId: "viewer-1" },
    query: { bbox: "37.5,55.7,37.8,55.9", zoom: "14", limit: "1" },
    repository: backend.createInMemoryMapCharactersReadRepository([candidate(1), candidate(2)])
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.limit, 1);
  assert.equal(result.body.returned, 1);
});
