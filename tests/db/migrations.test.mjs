import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("migration discovery is deterministic and ordered", () => {
  const ordered = backend.orderedMigrations();

  assert.deepEqual(ordered.map((migration) => migration.id), [
    "0001_platform_baseline",
    "0002_account_character_onboarding",
    "0003_status_selection",
    "0004_geo_zones_and_spots",
    "0005_district_chat",
    "0006_local_minigame_foundation",
    "0007_family_foundation",
    "0008_family_governance",
    "0009_congress_chat",
    "0010_moderation_and_safety",
    "0011_platform_audit_events",
    "0012_platform_durable_runtime_stores"
  ]);
  assert.equal(ordered[0].owningSlices.includes("platform"), true);
  assert.equal(ordered[1].owningSlices.includes("account-and-character-onboarding"), true);
  assert.equal(ordered[2].owningSlices.includes("status-selection"), true);
  assert.equal(ordered[3].owningSlices.includes("geo-zones-and-spots"), true);
  assert.equal(ordered[4].owningSlices.includes("district-chat"), true);
  assert.equal(ordered[4].owningSlices.includes("geo-zones-and-spots"), true);
  assert.equal(ordered[5].owningSlices.includes("local-minigame-foundation"), true);
  assert.equal(ordered[6].owningSlices.includes("family-foundation"), true);
  assert.equal(ordered[7].owningSlices.includes("family-governance"), true);
  assert.equal(ordered[8].owningSlices.includes("congress-chat"), true);
  assert.equal(ordered[9].owningSlices.includes("moderation-and-safety"), true);
  assert.equal(ordered[10].owningSlices.includes("platform"), true);
  assert.equal(ordered[11].owningSlices.includes("platform"), true);
  assert.equal(ordered[11].owningSlices.includes("telegram-notifications"), true);
});

test("migration up/down smoke includes platform onboarding status geo district chat mini-game family and audit tables", () => {
  const up = backend.migrationSqlPlan("up").join(";\n");
  const down = backend.migrationSqlPlan("down").join(";\n");

  assert.match(up, /CREATE EXTENSION IF NOT EXISTS postgis/);
  assert.match(up, /CREATE EXTENSION IF NOT EXISTS pgcrypto/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS schema_migrations/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS operation_log/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS outbox_events/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS audit_events/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS auth_sessions/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS telegram_update_dedup/);
  assert.match(up, /highest_processed_update_id bigint NOT NULL/);
  assert.match(up, /ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS topic_key text NULL/);
  assert.match(up, /ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS failure_reason text NULL/);
  assert.match(up, /actor_account_id text NOT NULL/);
  assert.match(up, /action text NOT NULL/);
  assert.match(up, /reason_code text NULL/);
  assert.match(up, /metadata jsonb NOT NULL DEFAULT '\{\}'::jsonb/);
  assert.match(up, /CHECK \(NOT \(metadata \? 'body'\)\)/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS accounts/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS characters/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS character_skill_states/);
  assert.match(up, /skill_set_choice_state text NOT NULL DEFAULT 'provisional'/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS status_topics/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS status_presets/);
  assert.match(up, /CHECK \(key IN \('school', 'students', 'party', 'hobbies', 'mutual_help', 'philosophy'\)\)/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS cities/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS geo_zones/);
  assert.match(up, /geometry geometry\(Geometry, 4326\) NULL/);
  assert.match(up, /GeometryType\(geometry\) IN \('POLYGON', 'MULTIPOLYGON'\)/);
  assert.match(up, /UNIQUE \(id, zone_kind\)/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS districts/);
  assert.match(up, /zone_kind text NOT NULL DEFAULT 'district' CHECK \(zone_kind = 'district'\)/);
  assert.match(up, /FOREIGN KEY \(geo_zone_id, zone_kind\) REFERENCES geo_zones\(id, zone_kind\) ON DELETE RESTRICT/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS spots/);
  assert.match(up, /zone_kind text NOT NULL DEFAULT 'spot' CHECK \(zone_kind = 'spot'\)/);
  assert.match(up, /short_code text NOT NULL UNIQUE CHECK \(short_code ~ '\^\[A-Z\]\{3\}\[0-9\]\?\$'\)/);
  assert.match(up, /center geography\(Point, 4326\) NOT NULL/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS district_chats/);
  assert.match(up, /district_id uuid NOT NULL UNIQUE/);
  assert.match(up, /FOREIGN KEY \(district_id, geo_zone_id\) REFERENCES districts\(id, geo_zone_id\) ON DELETE RESTRICT/);
  assert.match(up, /CREATE TRIGGER district_chats_reject_inactive_district_before_write/);
  assert.match(up, /CREATE TRIGGER districts_ensure_active_chat_after_write/);
  assert.match(up, /CREATE TRIGGER geo_zones_ensure_active_district_chats_after_write/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS mini_game_definitions/);
  assert.match(up, /key text NOT NULL UNIQUE CHECK \(key ~ '\^\[a-z\]\[a-z0-9_-\]\{2,39\}\$'\)/);
  assert.match(up, /requires_social_spot boolean NOT NULL DEFAULT false/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS mini_game_rooms/);
  assert.match(up, /host_character_id uuid NOT NULL REFERENCES characters\(id\) ON DELETE RESTRICT/);
  assert.match(up, /spot_id uuid NULL REFERENCES spots\(id\) ON DELETE RESTRICT/);
  assert.match(up, /state text NOT NULL DEFAULT 'waiting' CHECK \(state IN \('waiting', 'started', 'cancelled', 'expired'\)\)/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS mini_game_participants/);
  assert.match(up, /trust_warning text NOT NULL DEFAULT 'none' CHECK \(trust_warning IN \('none', 'restricted', 'review_required'\)\)/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS mini_game_sessions/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS families/);
  assert.match(up, /tag text NOT NULL UNIQUE CHECK \(tag ~ '\^\[A-Z0-9\]\{3,8\}\$'\)/);
  assert.match(up, /family_type text NOT NULL DEFAULT 'white' CHECK \(family_type IN \('white', 'state'\)\)/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS family_members/);
  assert.match(up, /character_id uuid NOT NULL REFERENCES characters\(id\) ON DELETE RESTRICT/);
  assert.match(up, /state text NOT NULL DEFAULT 'active' CHECK \(state IN \('active', 'leave_requested', 'left'\)\)/);
  assert.match(up, /family_members_one_current_per_character_uidx[\s\S]+WHERE state IN \('active', 'leave_requested'\)/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS family_elders/);
  assert.match(up, /CREATE OR REPLACE FUNCTION family_elders_require_active_member\(\)/);
  assert.match(up, /IF NEW\.state = 'active' AND NOT EXISTS/);
  assert.match(up, /WHERE family_id = NEW\.family_id\s+AND character_id = NEW\.character_id\s+AND state = 'active'/);
  assert.match(up, /CREATE TRIGGER family_elders_require_active_member_before_write/);
  assert.match(up, /WHERE family_id = OLD\.family_id\s+AND character_id = OLD\.character_id\s+AND state = 'active'/);
  assert.match(up, /CREATE TRIGGER family_members_preserve_elder_membership_before_change/);
  assert.match(up, /family_invites_one_pending_per_family_character_uidx[\s\S]+WHERE state = 'pending'/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS family_votes/);
  assert.match(up, /decision_type text NOT NULL CHECK \(decision_type IN \('normal_decision', 'remove_member', 'remove_elder', 'restore_elder'\)\)/);
  assert.match(up, /state text NOT NULL DEFAULT 'open' CHECK \(state IN \('open', 'approved', 'rejected', 'blocked'\)\)/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS family_vote_ballots/);
  assert.match(up, /UNIQUE \(vote_id, elder_character_id\)/);
  assert.match(up, /CREATE OR REPLACE FUNCTION family_votes_restore_target_is_removed_elder\(\)/);
  assert.match(up, /WHERE family_id = NEW\.family_id\s+AND character_id = NEW\.target_character_id\s+AND state = 'removed'/);
  assert.match(up, /CREATE TRIGGER family_votes_restore_target_is_removed_elder_before_write/);
  assert.match(up, /CREATE TRIGGER family_vote_ballots_match_vote_family_before_write/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS congress_chats/);
  assert.match(up, /family_id uuid NOT NULL UNIQUE REFERENCES families\(id\) ON DELETE CASCADE/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS congress_chat_messages/);
  assert.match(up, /message_type text NOT NULL DEFAULT 'text' CHECK \(message_type = 'text'\)/);
  assert.match(up, /body text NOT NULL CHECK \(char_length\(body\) BETWEEN 1 AND 4096\)/);
  assert.match(up, /CREATE TRIGGER congress_chats_require_active_family_before_write/);
  assert.match(up, /CREATE TRIGGER congress_chat_messages_require_active_elder_before_write/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS reports/);
  assert.match(up, /description text NOT NULL CHECK \(char_length\(description\) BETWEEN 1 AND 2000\)/);
  assert.match(up, /CHECK \(reporter_character_id <> target_character_id\)/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS character_blocks/);
  assert.match(up, /PRIMARY KEY \(blocker_character_id, blocked_character_id\)/);
  assert.match(up, /CREATE TABLE IF NOT EXISTS moderation_case_grants/);
  assert.match(up, /CHECK \(cardinality\(conversation_ids\) > 0 OR cardinality\(participant_ids\) > 0\)/);
  assert.match(up, /CREATE OR REPLACE FUNCTION moderation_case_grants_validate_report_scope\(\)/);
  assert.match(up, /report context grant conversation scope must match report evidence/);
  assert.match(up, /participant_id <> report_scope\.reporter_character_id/);
  assert.match(up, /NEW\.expires_at > NEW\.created_at \+ interval '24 hours'/);
  assert.match(up, /CREATE TRIGGER moderation_case_grants_validate_report_scope_before_write/);
  assert.match(up, /JOIN families f ON f\.id = cc\.family_id/);
  assert.match(up, /AND f\.state = 'active'/);
  assert.match(up, /WHERE family_id = NEW\.family_id\s+AND character_id = NEW\.author_character_id\s+AND state = 'active'/);
  assert.doesNotMatch(up, /reward|resource|inventory|dataset|score|gameplay_result/i);
  assert.match(down, /DROP TABLE IF EXISTS outbox_events/);
  assert.match(down, /DROP TABLE IF EXISTS auth_sessions/);
  assert.match(down, /DROP TABLE IF EXISTS telegram_update_dedup/);
  assert.match(down, /ALTER TABLE outbox_events DROP COLUMN IF EXISTS topic_key/);
  assert.match(down, /DROP TABLE IF EXISTS characters/);
  assert.match(down, /DROP TABLE IF EXISTS status_presets/);
  assert.match(down, /DROP TABLE IF EXISTS district_chats/);
  assert.match(down, /DROP TABLE IF EXISTS mini_game_sessions/);
  assert.match(down, /DROP TABLE IF EXISTS mini_game_participants/);
  assert.match(down, /DROP TABLE IF EXISTS mini_game_rooms/);
  assert.match(down, /DROP TABLE IF EXISTS mini_game_definitions/);
  assert.match(down, /DROP TABLE IF EXISTS family_elders/);
  assert.match(down, /DROP TABLE IF EXISTS family_vote_ballots/);
  assert.match(down, /DROP TABLE IF EXISTS family_votes/);
  assert.match(down, /DROP TABLE IF EXISTS congress_chat_messages/);
  assert.match(down, /DROP TABLE IF EXISTS congress_chats/);
  assert.match(down, /DROP TABLE IF EXISTS moderation_case_grants/);
  assert.match(down, /DROP TABLE IF EXISTS audit_events/);
  assert.match(down, /DROP FUNCTION IF EXISTS moderation_case_grants_validate_report_scope\(\)/);
  assert.match(down, /DROP TABLE IF EXISTS character_blocks/);
  assert.match(down, /DROP TABLE IF EXISTS reports/);
  assert.match(down, /DROP FUNCTION IF EXISTS family_votes_restore_target_is_removed_elder\(\)/);
  assert.match(down, /DROP FUNCTION IF EXISTS congress_chat_messages_require_active_elder\(\)/);
  assert.match(down, /DROP FUNCTION IF EXISTS family_elders_require_active_member\(\)/);
  assert.match(down, /DROP TABLE IF EXISTS family_members/);
  assert.match(down, /DROP TABLE IF EXISTS families/);
  assert.match(down, /DROP TABLE IF EXISTS spots/);
  assert.match(down, /DROP TABLE IF EXISTS geo_zones/);
  assert.doesNotMatch(down, /DROP EXTENSION/);
});

test("PostGIS availability check is explicit and not faked", () => {
  assert.equal(backend.postgisAvailabilitySql, "SELECT PostGIS_Full_Version() AS postgis_full_version");
});

test("DATABASE_URL parser validates PostgreSQL URLs and redacts credentials", () => {
  assert.deepEqual(backend.parseDatabaseConfig({}), { databaseUrl: null });
  assert.equal(
    backend.parseDatabaseConfig({ DATABASE_URL: "postgresql://user:pass@localhost:5432/synaps" }).databaseUrl,
    "postgresql://user:pass@localhost:5432/synaps"
  );
  assert.equal(
    backend.redactDatabaseUrl("postgresql://user:pass@localhost:5432/synaps"),
    "postgresql://***:***@localhost:5432/synaps"
  );
  assert.throws(() => backend.parseDatabaseConfig({ DATABASE_URL: "http://localhost" }), /postgres/);
});

test("package exposes production migration command", async () => {
  const packageJson = await import("node:fs/promises")
    .then((fs) => fs.readFile(path.join(root, "package.json"), "utf8"))
    .then(JSON.parse);

  assert.equal(packageJson.scripts["db:migrate"], "npm run build && node scripts/db-migrate.mjs");
});

test("migration transaction rolls back on failure", async () => {
  const statements = [];
  const executor = {
    async execute(sql) {
      statements.push(sql);
      if (sql === "FAIL") {
        throw new Error("boom");
      }
    }
  };

  await assert.rejects(
    () => backend.runMigrationInTransaction(
      executor,
      {
        id: "9999_failure_test",
        description: "failure test",
        owningSlices: ["platform"],
        up: ["SELECT 1", "FAIL"],
        down: []
      },
      "up"
    ),
    /boom/
  );

  assert.deepEqual(statements, ["BEGIN", "SELECT 1", "FAIL", "ROLLBACK"]);
});

test("migration runner reads ledger and skips already-applied up migrations", async () => {
  const statements = [];
  const queries = [];
  const testMigrations = [
    {
      id: "0001_already_applied",
      description: "already applied",
      owningSlices: ["platform"],
      up: ["CREATE TABLE already_applied (id text PRIMARY KEY)"],
      down: ["DROP TABLE already_applied"]
    },
    {
      id: "0002_pending",
      description: "pending",
      owningSlices: ["platform"],
      up: ["CREATE TABLE pending (id text PRIMARY KEY)"],
      down: ["DROP TABLE pending"]
    }
  ];
  const executor = {
    async execute(sql) {
      statements.push(sql);
    },
    async query(sql) {
      queries.push(sql);
      return [{ id: "0001_already_applied" }];
    }
  };

  const result = await backend.runMigrations(executor, "up", testMigrations);

  assert.deepEqual(queries, ["SELECT id FROM schema_migrations ORDER BY id"]);
  assert.deepEqual(result, { applied: ["0002_pending"], skipped: ["0001_already_applied"] });
  assert.deepEqual(statements, [
    "BEGIN",
    "CREATE TABLE pending (id text PRIMARY KEY)",
    "INSERT INTO schema_migrations (id, description) VALUES ('0002_pending', 'pending') ON CONFLICT (id) DO NOTHING",
    "COMMIT"
  ]);
});

test("migration rerun skips all already-applied up migrations", async () => {
  const statements = [];
  const testMigrations = [
    {
      id: "0001_already_applied",
      description: "already applied",
      owningSlices: ["platform"],
      up: ["CREATE TABLE already_applied (id text PRIMARY KEY)"],
      down: ["DROP TABLE already_applied"]
    }
  ];
  const executor = {
    async execute(sql) {
      statements.push(sql);
    },
    async query() {
      return [{ id: "0001_already_applied" }];
    }
  };

  const result = await backend.runMigrations(executor, "up", testMigrations);

  assert.deepEqual(result, { applied: [], skipped: ["0001_already_applied"] });
  assert.deepEqual(statements, []);
});

test("migration down removes ledger entry before down statements", async () => {
  const statements = [];
  const executor = {
    async execute(sql) {
      statements.push(sql);
    }
  };

  await backend.runMigrationInTransaction(
    executor,
    {
      id: "9998_down_test",
      description: "down test",
      owningSlices: ["platform"],
      up: [],
      down: ["DROP TABLE IF EXISTS schema_migrations"]
    },
    "down"
  );

  assert.deepEqual(statements, [
    "BEGIN",
    "DELETE FROM schema_migrations WHERE id = '9998_down_test'",
    "DROP TABLE IF EXISTS schema_migrations",
    "COMMIT"
  ]);
});

test("DB verification smoke checks geo subtype integrity mismatches", async () => {
  const verifyDbSource = await import("node:fs/promises")
    .then((fs) => fs.readFile(path.join(root, "tests/db/verify-db.mjs"), "utf8"));

  assert.match(verifyDbSource, /district subtype mismatch was not rejected/);
  assert.match(verifyDbSource, /spot subtype mismatch was not rejected/);
  assert.match(verifyDbSource, /district chat was not auto-created/);
  assert.match(verifyDbSource, /district chat was tied to a spot/);
  assert.match(verifyDbSource, /disabled district chat direct insert was not rejected/);
  assert.match(verifyDbSource, /removed elder leave request was not persistable/);
  assert.match(verifyDbSource, /duplicate active family membership was not rejected/);
  assert.match(verifyDbSource, /duplicate pending family invite was not rejected/);
  assert.match(verifyDbSource, /system family seed was not applied/);
  assert.match(verifyDbSource, /system family seed replay churned updated_at/);
  assert.match(verifyDbSource, /familyFoundationSeedSql/);
  assert.match(verifyDbSource, /non-elder congress message was not rejected/);
  assert.match(verifyDbSource, /left member congress message was not rejected/);
  assert.match(verifyDbSource, /audit event was not stored/);
  assert.match(verifyDbSource, /unsafe audit metadata was not rejected/);
  assert.match(verifyDbSource, /auth session was not stored/);
  assert.match(verifyDbSource, /telegram update high-watermark regressed/);
  assert.match(verifyDbSource, /outbox event metadata was not stored/);
  assert.match(verifyDbSource, /EXCEPTION WHEN foreign_key_violation THEN/);
  assert.match(verifyDbSource, /EXCEPTION WHEN check_violation THEN/);
});
