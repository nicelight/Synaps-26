import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("district chat migration declares geo boundary ownership for district identity constraint", () => {
  const migration = backend.orderedMigrations().find((candidate) => candidate.id === "0005_district_chat");
  assert.equal(migration?.owningSlices.includes("district-chat"), true);
  assert.equal(migration?.owningSlices.includes("geo-zones-and-spots"), true);

  const up = migration.up.join(";\n");
  assert.match(up, /CREATE TABLE IF NOT EXISTS district_chats/);
  assert.match(up, /ALTER TABLE districts ADD CONSTRAINT districts_id_geo_zone_id_unique/);
  assert.match(up, /FOREIGN KEY \(district_id, geo_zone_id\) REFERENCES districts\(id, geo_zone_id\) ON DELETE RESTRICT/);
  assert.match(up, /INNER JOIN geo_zones ON geo_zones\.id = districts\.geo_zone_id/);
  assert.match(up, /geo_zones\.zone_kind = 'district' AND geo_zones\.state = 'active'/);
  assert.doesNotMatch(up, /REFERENCES spots/);
  assert.doesNotMatch(up, /spot_id/);
});

test("district chat migration backfills and maintains one chat for each active district", () => {
  const up = backend.migrationSqlPlan("up").join(";\n");

  assert.match(up, /INSERT INTO district_chats \(district_id, geo_zone_id\)/);
  assert.match(up, /ON CONFLICT \(district_id\) DO NOTHING/);
  assert.match(up, /CREATE TRIGGER districts_ensure_active_chat_after_write/);
  assert.match(up, /CREATE TRIGGER geo_zones_ensure_active_district_chats_after_write/);
  assert.match(up, /CREATE TRIGGER district_chats_reject_inactive_district_before_write/);
  assert.match(up, /district_chats requires an active district GeoZone/);
  assert.match(up, /district_id uuid NOT NULL UNIQUE/);
});
