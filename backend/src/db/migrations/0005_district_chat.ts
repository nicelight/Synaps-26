import type { SqlMigration } from "./types.js";

export const districtChatMigration: SqlMigration = {
  id: "0005_district_chat",
  description: "Create persistent district chat table with active district guards and geo boundary constraints.",
  owningSlices: ["district-chat", "geo-zones-and-spots"],
  up: [
    "ALTER TABLE districts ADD CONSTRAINT districts_id_geo_zone_id_unique UNIQUE (id, geo_zone_id)",
    `CREATE TABLE IF NOT EXISTS district_chats (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      district_id uuid NOT NULL UNIQUE,
      geo_zone_id uuid NOT NULL,
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (district_id, geo_zone_id) REFERENCES districts(id, geo_zone_id) ON DELETE RESTRICT
    )`,
    `CREATE OR REPLACE FUNCTION reject_inactive_district_chat()
      RETURNS trigger AS $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM districts
          INNER JOIN geo_zones ON geo_zones.id = districts.geo_zone_id
          WHERE districts.id = NEW.district_id
            AND districts.geo_zone_id = NEW.geo_zone_id
            AND geo_zones.zone_kind = 'district'
            AND geo_zones.state = 'active'
        ) THEN
          RAISE EXCEPTION 'district_chats requires an active district GeoZone'
            USING ERRCODE = '23514';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql`,
    `CREATE TRIGGER district_chats_reject_inactive_district_before_write
      BEFORE INSERT OR UPDATE OF district_id, geo_zone_id ON district_chats
      FOR EACH ROW
      EXECUTE FUNCTION reject_inactive_district_chat()`,
    `INSERT INTO district_chats (district_id, geo_zone_id)
      SELECT districts.id, districts.geo_zone_id
      FROM districts
      INNER JOIN geo_zones ON geo_zones.id = districts.geo_zone_id
      WHERE geo_zones.zone_kind = 'district' AND geo_zones.state = 'active'
      ON CONFLICT (district_id) DO NOTHING`,
    `CREATE OR REPLACE FUNCTION ensure_active_district_chat()
      RETURNS trigger AS $$
      BEGIN
        INSERT INTO district_chats (district_id, geo_zone_id)
          SELECT NEW.id, NEW.geo_zone_id
          FROM geo_zones
          WHERE geo_zones.id = NEW.geo_zone_id
            AND geo_zones.zone_kind = 'district'
            AND geo_zones.state = 'active'
          ON CONFLICT (district_id) DO NOTHING;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql`,
    `CREATE TRIGGER districts_ensure_active_chat_after_write
      AFTER INSERT OR UPDATE OF geo_zone_id ON districts
      FOR EACH ROW
      EXECUTE FUNCTION ensure_active_district_chat()`,
    `CREATE OR REPLACE FUNCTION ensure_active_district_chats_for_geo_zone()
      RETURNS trigger AS $$
      BEGIN
        IF NEW.zone_kind = 'district' AND NEW.state = 'active' THEN
          INSERT INTO district_chats (district_id, geo_zone_id)
            SELECT districts.id, districts.geo_zone_id
            FROM districts
            WHERE districts.geo_zone_id = NEW.id
            ON CONFLICT (district_id) DO NOTHING;
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql`,
    `CREATE TRIGGER geo_zones_ensure_active_district_chats_after_write
      AFTER INSERT OR UPDATE OF state ON geo_zones
      FOR EACH ROW
      EXECUTE FUNCTION ensure_active_district_chats_for_geo_zone()`,
    "CREATE INDEX IF NOT EXISTS district_chats_geo_zone_idx ON district_chats (geo_zone_id)",
    "CREATE INDEX IF NOT EXISTS district_chats_created_at_idx ON district_chats (created_at)"
  ],
  down: [
    "DROP INDEX IF EXISTS district_chats_created_at_idx",
    "DROP INDEX IF EXISTS district_chats_geo_zone_idx",
    "DROP TRIGGER IF EXISTS geo_zones_ensure_active_district_chats_after_write ON geo_zones",
    "DROP FUNCTION IF EXISTS ensure_active_district_chats_for_geo_zone()",
    "DROP TRIGGER IF EXISTS districts_ensure_active_chat_after_write ON districts",
    "DROP FUNCTION IF EXISTS ensure_active_district_chat()",
    "DROP TRIGGER IF EXISTS district_chats_reject_inactive_district_before_write ON district_chats",
    "DROP FUNCTION IF EXISTS reject_inactive_district_chat()",
    "DROP TABLE IF EXISTS district_chats",
    "ALTER TABLE districts DROP CONSTRAINT IF EXISTS districts_id_geo_zone_id_unique"
  ]
};
