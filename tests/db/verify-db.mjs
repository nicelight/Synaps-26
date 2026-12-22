import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
await loadDotEnv(path.join(root, ".env"));
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const artifactDirectory = path.join(root, "dist", "db-verify");
const artifactPath = path.join(artifactDirectory, "db-verify-result.json");
const sqlFilePath = path.join(artifactDirectory, "db-verify.sql");
await mkdir(artifactDirectory, { recursive: true });
const familyFoundationSeedStatement = backend.familyFoundationSeedSql.join(";\n");

let config;
try {
  config = backend.parseDatabaseConfig(process.env);
} catch (error) {
  await writeResult({ status: "failed", reason: error.message });
  throw error;
}

if (!config.databaseUrl) {
  await writeResult({ status: "skipped", reason: "DATABASE_URL is not set" });
  console.log("DB verification skipped: DATABASE_URL is not set.");
  process.exit(0);
}

const psqlVersion = spawnSync("psql", ["--version"], { encoding: "utf8" });
if (psqlVersion.status !== 0) {
  await writeResult({ status: "skipped", reason: "psql CLI is not available" });
  console.log("DB verification skipped: psql CLI is not available.");
  process.exit(0);
}

const sql = [
  ...backend.migrationSqlPlan("up"),
  "INSERT INTO families (id, name, tag, family_type, color, state) VALUES ('00000000-0000-4000-8000-000000000008', 'Stale State', 'STATE', 'white', 'white', 'active')",
  ...backend.familyFoundationSeedSql,
  `DO $$
  DECLARE
    city_id uuid;
    district_zone_id uuid;
    disabled_district_zone_id uuid;
    spot_zone_id uuid;
    smoke_district_id uuid;
    disabled_district_id uuid;
    district_chat_count integer;
    account_1_id uuid;
    account_2_id uuid;
    account_3_id uuid;
    family_1_id uuid;
    family_2_id uuid;
    congress_chat_id uuid;
    audit_event_count integer;
    elder_character_id uuid;
    invited_character_id uuid;
    inviter_character_id uuid;
    system_family_updated_at_before timestamptz;
    system_family_updated_at_after timestamptz;
  BEGIN
    INSERT INTO cities (name, slug) VALUES ('Subtype Smoke City', 'subtype-smoke-city') RETURNING id INTO city_id;
    INSERT INTO geo_zones (city_id, zone_kind, name, geometry)
    VALUES (city_id, 'district', 'Subtype Smoke District', ST_GeomFromText('POLYGON((37.6 55.7,37.7 55.7,37.7 55.8,37.6 55.7))', 4326))
    RETURNING id INTO district_zone_id;
    INSERT INTO geo_zones (city_id, zone_kind, name, state, disabled_at, geometry)
    VALUES (city_id, 'district', 'Subtype Smoke Disabled District', 'disabled', now(), ST_GeomFromText('POLYGON((37.8 55.7,37.9 55.7,37.9 55.8,37.8 55.7))', 4326))
    RETURNING id INTO disabled_district_zone_id;
    INSERT INTO geo_zones (city_id, zone_kind, name)
    VALUES (city_id, 'spot', 'Subtype Smoke Spot')
    RETURNING id INTO spot_zone_id;

    INSERT INTO districts (geo_zone_id, district_code) VALUES (district_zone_id, 'SMOKE') RETURNING id INTO smoke_district_id;
    INSERT INTO districts (geo_zone_id, district_code) VALUES (disabled_district_zone_id, 'SMOKEDISABLED') RETURNING id INTO disabled_district_id;

    SELECT count(*) INTO district_chat_count
    FROM district_chats
    WHERE district_chats.district_id = smoke_district_id AND district_chats.geo_zone_id = district_zone_id;
    IF district_chat_count <> 1 THEN
      RAISE EXCEPTION 'district chat was not auto-created';
    END IF;

    BEGIN
      INSERT INTO districts (geo_zone_id, district_code) VALUES (spot_zone_id, 'BADSPOT');
      RAISE EXCEPTION 'district subtype mismatch was not rejected';
    EXCEPTION WHEN foreign_key_violation THEN
      NULL;
    END;

    BEGIN
      INSERT INTO district_chats (district_id, geo_zone_id) VALUES (gen_random_uuid(), spot_zone_id);
      RAISE EXCEPTION 'district chat was tied to a spot';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    BEGIN
      INSERT INTO district_chats (district_id, geo_zone_id) VALUES (disabled_district_id, disabled_district_zone_id);
      RAISE EXCEPTION 'disabled district chat direct insert was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    BEGIN
      INSERT INTO spots (geo_zone_id, spot_kind, short_code, center, radius_meters)
      VALUES (district_zone_id, 'social', 'BAD', ST_SetSRID(ST_MakePoint(37.6, 55.7), 4326)::geography, 10);
      RAISE EXCEPTION 'spot subtype mismatch was not rejected';
    EXCEPTION WHEN foreign_key_violation THEN
      NULL;
    END;

    INSERT INTO audit_events (actor_account_id, actor_character_id, action, reason_code, target_ref, metadata)
    VALUES ('acc-audit-smoke', 'char-audit-smoke', 'admin.chat_search_performed', 'system_debug', 'admin:chat-search', '{"reason_code":"system_debug","result_count":1,"context_count":0}'::jsonb);
    SELECT count(*) INTO audit_event_count
    FROM audit_events
    WHERE actor_account_id = 'acc-audit-smoke' AND action = 'admin.chat_search_performed';
    IF audit_event_count <> 1 THEN
      RAISE EXCEPTION 'audit event was not stored';
    END IF;
    BEGIN
      INSERT INTO audit_events (actor_account_id, action, target_ref, metadata)
      VALUES ('acc-audit-smoke', 'unsafe.audit', 'admin:unsafe', '{"body":"must-not-store"}'::jsonb);
      RAISE EXCEPTION 'unsafe audit metadata was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    INSERT INTO auth_sessions (session_id, account_id, telegram_user_id, created_at, expires_at, absolute_expires_at)
    VALUES ('session-smoke', 'acc-session-smoke', 'tg-session-smoke', now(), now() + interval '24 hours', now() + interval '30 days');
    IF NOT EXISTS (SELECT 1 FROM auth_sessions WHERE session_id = 'session-smoke' AND revoked_at IS NULL) THEN
      RAISE EXCEPTION 'auth session was not stored';
    END IF;
    INSERT INTO telegram_update_dedup (id, highest_processed_update_id)
    VALUES (true, 100)
    ON CONFLICT (id) DO UPDATE SET highest_processed_update_id = EXCLUDED.highest_processed_update_id;
    INSERT INTO telegram_update_dedup (id, highest_processed_update_id)
    VALUES (true, 99)
    ON CONFLICT (id) DO UPDATE
    SET highest_processed_update_id = EXCLUDED.highest_processed_update_id
    WHERE telegram_update_dedup.highest_processed_update_id < EXCLUDED.highest_processed_update_id;
    IF NOT EXISTS (SELECT 1 FROM telegram_update_dedup WHERE highest_processed_update_id = 100) THEN
      RAISE EXCEPTION 'telegram update high-watermark regressed';
    END IF;
    INSERT INTO outbox_events (event_type, aggregate_type, aggregate_id, payload, event_group, owning_slice, topic_key, producer_source)
    VALUES ('character.status_updated', 'character.*', 'character:smoke', '{"character_id":"char-smoke","revision":1}'::jsonb, 'character.*', 'status-selection', 'character:char-smoke:self', 'db-verify');
    IF NOT EXISTS (SELECT 1 FROM outbox_events WHERE topic_key = 'character:char-smoke:self' AND status = 'pending') THEN
      RAISE EXCEPTION 'outbox event metadata was not stored';
    END IF;

    INSERT INTO accounts (telegram_user_id) VALUES ('family-smoke-1') RETURNING id INTO account_1_id;
    INSERT INTO accounts (telegram_user_id) VALUES ('family-smoke-2') RETURNING id INTO account_2_id;
    INSERT INTO accounts (telegram_user_id) VALUES ('family-smoke-3') RETURNING id INTO account_3_id;
    INSERT INTO characters (account_id, nickname, gender, avatar_url, nickname_locked_after, gender_locked_after)
    VALUES (account_1_id, 'Family Smoke Elder', 'male', 'about:blank', now(), now()) RETURNING id INTO elder_character_id;
    INSERT INTO characters (account_id, nickname, gender, avatar_url, nickname_locked_after, gender_locked_after)
    VALUES (account_2_id, 'Family Smoke Invited', 'female', 'about:blank', now(), now()) RETURNING id INTO invited_character_id;
    INSERT INTO characters (account_id, nickname, gender, avatar_url, nickname_locked_after, gender_locked_after)
    VALUES (account_3_id, 'Family Smoke Inviter', 'male', 'about:blank', now(), now()) RETURNING id INTO inviter_character_id;
    IF NOT EXISTS (
      SELECT 1 FROM families
      WHERE id = '00000000-0000-4000-8000-000000000009'
        AND tag = 'STATE'
        AND name = 'Государство'
        AND family_type = 'state'
        AND color = 'state'
        AND state = 'active'
    ) THEN
      RAISE EXCEPTION 'system family seed was not applied';
    END IF;
    SELECT updated_at INTO system_family_updated_at_before
    FROM families
    WHERE id = '00000000-0000-4000-8000-000000000009' AND tag = 'STATE';
    EXECUTE $family_seed$${familyFoundationSeedStatement}$family_seed$;
    SELECT updated_at INTO system_family_updated_at_after
    FROM families
    WHERE id = '00000000-0000-4000-8000-000000000009' AND tag = 'STATE';
    IF system_family_updated_at_after IS DISTINCT FROM system_family_updated_at_before THEN
      RAISE EXCEPTION 'system family seed replay churned updated_at';
    END IF;
    INSERT INTO families (name, tag) VALUES ('Family Smoke One', 'FSM1') RETURNING id INTO family_1_id;
    INSERT INTO families (name, tag) VALUES ('Family Smoke Two', 'FSM2') RETURNING id INTO family_2_id;
    INSERT INTO family_members (family_id, character_id) VALUES (family_1_id, elder_character_id);
    INSERT INTO family_elders (family_id, character_id) VALUES (family_1_id, elder_character_id);
    INSERT INTO congress_chats (family_id) VALUES (family_1_id) RETURNING id INTO congress_chat_id;
    INSERT INTO congress_chat_messages (congress_chat_id, family_id, author_character_id, body)
    VALUES (congress_chat_id, family_1_id, elder_character_id, 'congress smoke ok');
    INSERT INTO family_members (family_id, character_id) VALUES (family_1_id, invited_character_id);

    UPDATE families SET state = 'archived' WHERE id = family_1_id;
    BEGIN
      INSERT INTO congress_chat_messages (congress_chat_id, family_id, author_character_id, body)
      VALUES (congress_chat_id, family_1_id, elder_character_id, 'inactive family congress smoke');
      RAISE EXCEPTION 'inactive family congress message was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;
    UPDATE families SET state = 'active' WHERE id = family_1_id;

    BEGIN
      INSERT INTO congress_chat_messages (congress_chat_id, family_id, author_character_id, body)
      VALUES (congress_chat_id, family_1_id, invited_character_id, 'non elder congress smoke');
      RAISE EXCEPTION 'non-elder congress message was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    BEGIN
      UPDATE family_members SET state = 'leave_requested', leave_requested_at = now(), leave_after = now() + interval '7 days'
      WHERE family_id = family_1_id AND character_id = elder_character_id;
      RAISE EXCEPTION 'active elder leave request was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    UPDATE family_elders SET state = 'removed', removed_at = now()
    WHERE family_id = family_1_id AND character_id = elder_character_id;
    UPDATE family_members SET state = 'leave_requested', leave_requested_at = now(), leave_after = now() + interval '7 days'
    WHERE family_id = family_1_id AND character_id = elder_character_id;
    IF NOT EXISTS (
      SELECT 1 FROM family_members
      WHERE family_id = family_1_id AND character_id = elder_character_id AND state = 'leave_requested'
    ) THEN
      RAISE EXCEPTION 'removed elder leave request was not persistable';
    END IF;

    BEGIN
      INSERT INTO congress_chat_messages (congress_chat_id, family_id, author_character_id, body)
      VALUES (congress_chat_id, family_1_id, elder_character_id, 'left member congress smoke');
      RAISE EXCEPTION 'left member congress message was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    BEGIN
      INSERT INTO family_members (family_id, character_id) VALUES (family_2_id, invited_character_id);
      RAISE EXCEPTION 'duplicate active family membership was not rejected';
    EXCEPTION WHEN unique_violation THEN
      NULL;
    END;

    INSERT INTO family_members (family_id, character_id) VALUES (family_1_id, inviter_character_id);
    INSERT INTO family_invites (family_id, invited_character_id, invited_by_character_id)
    VALUES (family_1_id, invited_character_id, inviter_character_id);
    BEGIN
      INSERT INTO family_invites (family_id, invited_character_id, invited_by_character_id)
      VALUES (family_1_id, invited_character_id, inviter_character_id);
      RAISE EXCEPTION 'duplicate pending family invite was not rejected';
    EXCEPTION WHEN unique_violation THEN
      NULL;
    END;
  END $$`,
  backend.postgisAvailabilitySql,
  ...backend.migrationSqlPlan("down")
].join(";\n") + ";\n";
await writeFile(sqlFilePath, sql, "utf8");

const result = spawnSync("psql", [config.databaseUrl, "-v", "ON_ERROR_STOP=1", "-f", sqlFilePath], {
  encoding: "utf8",
  env: { ...process.env, PGPASSWORD: process.env.PGPASSWORD ?? "" }
});

if (result.status !== 0) {
  await writeResult({
    status: "failed",
    reason: result.error?.message ?? "psql migration/PostGIS smoke failed",
    stderr: scrub(result.stderr),
    databaseUrl: backend.redactDatabaseUrl(config.databaseUrl)
  });
  if (typeof result.stderr === "string") {
    process.stderr.write(result.stderr);
  }
  process.exit(result.status ?? 1);
}

await writeResult({
  status: "passed",
  reason: "migrations up/down and PostGIS check succeeded on configured database",
  databaseUrl: backend.redactDatabaseUrl(config.databaseUrl)
});
console.log("DB verification passed on configured PostgreSQL/PostGIS database.");

async function writeResult(result) {
  await writeFile(artifactPath, `${JSON.stringify({ ...result, checkedAt: new Date().toISOString() }, null, 2)}\n`, "utf8");
}

function scrub(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.replaceAll(process.env.DATABASE_URL ?? "", "[DATABASE_URL]");
}

async function loadDotEnv(filePath) {
  let content;
  try {
    content = await readFile(filePath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return;
    }
    throw error;
  }

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const separatorIndex = line.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }
    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim().replace(/^['\"]|['\"]$/g, "");
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}
