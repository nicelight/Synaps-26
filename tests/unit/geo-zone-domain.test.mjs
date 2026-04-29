import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const polygon = {
  shapeType: "polygon",
  coordinates: [[
    [37.6, 55.7],
    [37.7, 55.7],
    [37.7, 55.8],
    [37.6, 55.7]
  ]]
};

const multiPolygon = {
  shapeType: "multipolygon",
  coordinates: [[[
    [37.6, 55.7],
    [37.7, 55.7],
    [37.7, 55.8],
    [37.6, 55.7]
  ]]]
};

test("district validation accepts polygon and multipolygon GeoZone geometry", () => {
  assert.equal(backend.validateDistrict({ zoneKind: "district", state: "active", geometry: polygon }).geometry, polygon);
  assert.equal(backend.validateDistrict({ zoneKind: "district", state: "active", geometry: multiPolygon }).geometry, multiPolygon);
});

test("district validation rejects circle, open rings and disabled state misuse", () => {
  assert.throws(
    () => backend.validateDistrict({
      zoneKind: "district",
      state: "active",
      geometry: { shapeType: "circle", center: { latitude: 55.75, longitude: 37.61 }, radiusMeters: 50 }
    }),
    { code: "DISTRICT_GEOMETRY_TYPE_INVALID" }
  );
  assert.throws(
    () => backend.validateDistrict({
      zoneKind: "district",
      state: "active",
      geometry: { shapeType: "polygon", coordinates: [[[37.6, 55.7], [37.7, 55.7], [37.7, 55.8], [37.8, 55.9]]] }
    }),
    { code: "GEO_GEOMETRY_INVALID" }
  );
  assert.throws(
    () => backend.validateDistrict({ zoneKind: "district", state: "disabled", geometry: polygon }),
    { code: "GEO_ZONE_DISABLED_AT_REQUIRED" }
  );
});

test("district validation rejects closed self-intersecting polygon", () => {
  assert.throws(
    () => backend.validateDistrict({
      zoneKind: "district",
      state: "active",
      geometry: {
        shapeType: "polygon",
        coordinates: [[
          [37.6, 55.7],
          [37.8, 55.9],
          [37.8, 55.7],
          [37.6, 55.9],
          [37.6, 55.7]
        ]]
      }
    }),
    { code: "GEO_GEOMETRY_INVALID" }
  );
});

test("spot validation requires circle geometry and valid short code", () => {
  const input = {
    zoneKind: "spot",
    state: "active",
    spotKind: "social",
    shortCode: "abc1",
    geometry: { shapeType: "circle", center: { latitude: 55.75, longitude: 37.61 }, radiusMeters: 25 }
  };

  assert.equal(backend.assertSpotShortCode(input.shortCode), "ABC1");
  assert.equal(backend.validateSpot(input), input);
  assert.throws(
    () => backend.validateSpot({ ...input, shortCode: "абв" }),
    { code: "SPOT_SHORT_CODE_INVALID" }
  );
  assert.throws(
    () => backend.validateSpot({ ...input, geometry: polygon }),
    { code: "SPOT_GEOMETRY_TYPE_INVALID" }
  );
  assert.throws(
    () => backend.validateSpot({ ...input, geometry: { ...input.geometry, radiusMeters: 0 } }),
    { code: "GEO_GEOMETRY_INVALID" }
  );
});

test("normal user spot visibility is active social or trash only", () => {
  assert.equal(backend.isNormalUserVisibleSpot({ state: "active", spotKind: "social" }), true);
  assert.equal(backend.isNormalUserVisibleSpot({ state: "active", spotKind: "trash" }), true);
  assert.equal(backend.isNormalUserVisibleSpot({ state: "active", spotKind: "other" }), false);
  assert.equal(backend.isNormalUserVisibleSpot({ state: "disabled", spotKind: "social" }), false);
});
