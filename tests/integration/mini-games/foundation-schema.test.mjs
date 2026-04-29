import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("mini-game foundation migration owns only foundation persistence fields", () => {
  const migration = backend.orderedMigrations().find((entry) => entry.id === "0006_local_minigame_foundation");
  assert.ok(migration);
  assert.deepEqual(migration.owningSlices, ["local-minigame-foundation"]);

  const up = migration.up.join(";\n");
  assert.match(up, /CREATE TABLE IF NOT EXISTS mini_game_definitions/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS mini_game_rooms/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS mini_game_participants/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS mini_game_sessions/);
  assert.match(up, /host_character_id uuid NOT NULL REFERENCES characters\(id\) ON DELETE RESTRICT/);
  assert.match(up, /spot_id uuid NULL REFERENCES spots\(id\) ON DELETE RESTRICT/);
  assert.match(up, /trust_warning text NOT NULL DEFAULT 'none'/);
  assert.doesNotMatch(up, /display_location|verified_location|latitude|longitude/i);
  assert.doesNotMatch(up, /gameplay|reward|resource|inventory|dataset|score|result/i);
});
