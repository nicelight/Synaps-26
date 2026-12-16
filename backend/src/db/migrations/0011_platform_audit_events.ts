import type { SqlMigration } from "./types.js";

export const platformAuditEventsMigration: SqlMigration = {
  id: "0011_platform_audit_events",
  description: "Create durable platform audit event table for admin and moderation actions.",
  owningSlices: ["platform", "admin-geo-and-roles", "moderation-and-safety"],
  up: [
    `CREATE TABLE IF NOT EXISTS audit_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      actor_account_id text NOT NULL,
      actor_character_id text NULL,
      action text NOT NULL,
      reason_code text NULL,
      target_ref text NOT NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      CHECK (jsonb_typeof(metadata) = 'object'),
      CHECK (NOT (metadata ? 'q')),
      CHECK (NOT (metadata ? 'query')),
      CHECK (NOT (metadata ? 'query_hash')),
      CHECK (NOT (metadata ? 'body')),
      CHECK (NOT (metadata ? 'verified_location')),
      CHECK (NOT (metadata ? 'initData')),
      CHECK (NOT (metadata ? 'sessionToken')),
      CHECK (NOT (metadata ? 'accessToken'))
    )`,
    "CREATE INDEX IF NOT EXISTS audit_events_actor_created_at_idx ON audit_events (actor_account_id, created_at DESC)",
    "CREATE INDEX IF NOT EXISTS audit_events_action_created_at_idx ON audit_events (action, created_at DESC)",
    "CREATE INDEX IF NOT EXISTS audit_events_reason_created_at_idx ON audit_events (reason_code, created_at DESC) WHERE reason_code IS NOT NULL"
  ],
  down: [
    "DROP INDEX IF EXISTS audit_events_reason_created_at_idx",
    "DROP INDEX IF EXISTS audit_events_action_created_at_idx",
    "DROP INDEX IF EXISTS audit_events_actor_created_at_idx",
    "DROP TABLE IF EXISTS audit_events"
  ]
};
