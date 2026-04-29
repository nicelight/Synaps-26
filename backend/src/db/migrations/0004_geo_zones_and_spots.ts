import type { SqlMigration } from "./types.js";

export const geoZonesAndSpotsMigration: SqlMigration = {
  id: "0004_geo_zones_and_spots",
  description: "Create geo zone, district and spot tables with PostGIS-aware constraints.",
  owningSlices: ["geo-zones-and-spots"],
  up: [
    `CREATE TABLE IF NOT EXISTS cities (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL,
      slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'disabled')),
      disabled_at timestamptz NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK ((state = 'active' AND disabled_at IS NULL) OR (state = 'disabled' AND disabled_at IS NOT NULL))
    )`,
    `CREATE TABLE IF NOT EXISTS geo_zones (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      city_id uuid NOT NULL REFERENCES cities(id) ON DELETE RESTRICT,
      zone_kind text NOT NULL CHECK (zone_kind IN ('district', 'spot')),
      name text NOT NULL,
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'disabled')),
      geometry geometry(Geometry, 4326) NULL,
      disabled_at timestamptz NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK ((state = 'active' AND disabled_at IS NULL) OR (state = 'disabled' AND disabled_at IS NOT NULL)),
      CHECK (geometry IS NULL OR ST_IsValid(geometry)),
      CHECK (zone_kind <> 'district' OR (geometry IS NOT NULL AND GeometryType(geometry) IN ('POLYGON', 'MULTIPOLYGON'))),
      CHECK (zone_kind <> 'spot' OR geometry IS NULL),
      UNIQUE (id, zone_kind)
    )`,
    `CREATE TABLE IF NOT EXISTS districts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      geo_zone_id uuid NOT NULL UNIQUE,
      zone_kind text NOT NULL DEFAULT 'district' CHECK (zone_kind = 'district'),
      district_code text NOT NULL UNIQUE CHECK (district_code ~ '^[A-Z0-9_-]{2,32}$'),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (geo_zone_id, zone_kind) REFERENCES geo_zones(id, zone_kind) ON DELETE RESTRICT
    )`,
    `CREATE TABLE IF NOT EXISTS spots (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      geo_zone_id uuid NOT NULL UNIQUE,
      zone_kind text NOT NULL DEFAULT 'spot' CHECK (zone_kind = 'spot'),
      spot_kind text NOT NULL CHECK (spot_kind IN ('social', 'trash', 'other')),
      short_code text NOT NULL UNIQUE CHECK (short_code ~ '^[A-Z]{3}[0-9]?$'),
      description text NOT NULL DEFAULT '',
      center geography(Point, 4326) NOT NULL,
      radius_meters numeric(10, 2) NOT NULL CHECK (radius_meters > 0),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (geo_zone_id, zone_kind) REFERENCES geo_zones(id, zone_kind) ON DELETE RESTRICT
    )`,
    "CREATE INDEX IF NOT EXISTS geo_zones_city_kind_state_idx ON geo_zones (city_id, zone_kind, state)",
    "CREATE INDEX IF NOT EXISTS geo_zones_geometry_gix ON geo_zones USING GIST (geometry)",
    "CREATE INDEX IF NOT EXISTS spots_kind_short_code_idx ON spots (spot_kind, short_code)",
    "CREATE INDEX IF NOT EXISTS spots_center_gix ON spots USING GIST (center)"
  ],
  down: [
    "DROP INDEX IF EXISTS spots_center_gix",
    "DROP INDEX IF EXISTS spots_kind_short_code_idx",
    "DROP INDEX IF EXISTS geo_zones_geometry_gix",
    "DROP INDEX IF EXISTS geo_zones_city_kind_state_idx",
    "DROP TABLE IF EXISTS spots",
    "DROP TABLE IF EXISTS districts",
    "DROP TABLE IF EXISTS geo_zones",
    "DROP TABLE IF EXISTS cities"
  ]
};
