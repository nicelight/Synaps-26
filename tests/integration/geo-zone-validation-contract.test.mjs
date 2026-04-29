import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("admin geo payloads can reuse FT-004 district validation without admin orchestration", () => {
  const adminPayload = {
    zoneKind: "district",
    state: "active",
    geometry: {
      shapeType: "polygon",
      coordinates: [[[37.6, 55.7], [37.7, 55.7], [37.7, 55.8], [37.6, 55.7]]]
    }
  };

  assert.doesNotThrow(() => backend.validateDistrict(adminPayload));
  assert.throws(
    () => backend.validateDistrict({ ...adminPayload, zoneKind: "spot" }),
    { code: "GEO_ZONE_KIND_INVALID" }
  );
});

test("admin geo payloads can reuse FT-004 spot validation without enabling disabled zones", () => {
  const disabledAt = new Date("2026-04-28T00:00:00.000Z");
  const adminPayload = {
    zoneKind: "spot",
    state: "disabled",
    disabledAt,
    spotKind: "trash",
    shortCode: "TRS",
    geometry: { shapeType: "circle", center: { latitude: 55.75, longitude: 37.61 }, radiusMeters: 10 }
  };

  assert.doesNotThrow(() => backend.validateSpot(adminPayload));
  assert.equal(backend.isNormalUserVisibleSpot(adminPayload), false);
  assert.throws(
    () => backend.validateSpot({ ...adminPayload, state: "active" }),
    { code: "GEO_ZONE_ACTIVE_DISABLED_AT_FORBIDDEN" }
  );
});
