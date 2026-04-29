import type { SqlMigration } from "./types.js";

export const platformBaselineMigration: SqlMigration = {
  id: "0001_platform_baseline",
  description: "Enable PostGIS and create platform migration, idempotency and outbox tables.",
  owningSlices: ["platform"],
  up: [
    "CREATE EXTENSION IF NOT EXISTS postgis",
    "CREATE EXTENSION IF NOT EXISTS pgcrypto",
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY,
      description text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS operation_log (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      actor_id text NOT NULL,
      operation_type text NOT NULL,
      operation_id text NOT NULL,
      request_hash text NOT NULL,
      result_ref text,
      status text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (actor_id, operation_type, operation_id)
    )`,
    "CREATE INDEX IF NOT EXISTS operation_log_created_at_idx ON operation_log (created_at)",
    `CREATE TABLE IF NOT EXISTS outbox_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      event_type text NOT NULL,
      aggregate_type text NOT NULL,
      aggregate_id text NOT NULL,
      payload jsonb NOT NULL,
      status text NOT NULL DEFAULT 'pending',
      created_at timestamptz NOT NULL DEFAULT now(),
      published_at timestamptz
    )`,
    "CREATE INDEX IF NOT EXISTS outbox_events_status_created_at_idx ON outbox_events (status, created_at)"
  ],
  down: [
    "DROP INDEX IF EXISTS outbox_events_status_created_at_idx",
    "DROP TABLE IF EXISTS outbox_events",
    "DROP INDEX IF EXISTS operation_log_created_at_idx",
    "DROP TABLE IF EXISTS operation_log",
    "DROP TABLE IF EXISTS schema_migrations"
  ]
};
