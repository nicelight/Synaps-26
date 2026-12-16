import type { SqlMigration } from "./types.js";

export const platformDurableRuntimeStoresMigration: SqlMigration = {
  id: "0012_platform_durable_runtime_stores",
  description: "Create durable runtime stores for auth sessions, Telegram webhook dedup and outbox delivery metadata.",
  owningSlices: ["platform", "account-and-character-onboarding", "telegram-notifications"],
  up: [
    `CREATE TABLE IF NOT EXISTS auth_sessions (
      session_id text PRIMARY KEY,
      account_id text NOT NULL,
      telegram_user_id text NOT NULL,
      created_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      absolute_expires_at timestamptz NOT NULL,
      revoked_at timestamptz NULL,
      CHECK (expires_at > created_at),
      CHECK (absolute_expires_at > created_at)
    )`,
    "CREATE INDEX IF NOT EXISTS auth_sessions_account_active_idx ON auth_sessions (account_id, expires_at) WHERE revoked_at IS NULL",
    "CREATE INDEX IF NOT EXISTS auth_sessions_telegram_user_active_idx ON auth_sessions (telegram_user_id, expires_at) WHERE revoked_at IS NULL",
    `CREATE TABLE IF NOT EXISTS telegram_update_dedup (
      id boolean PRIMARY KEY DEFAULT true CHECK (id),
      highest_processed_update_id bigint NOT NULL CHECK (highest_processed_update_id >= 0),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    "ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS event_group text NULL",
    "ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS owning_slice text NULL",
    "ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS topic_key text NULL",
    "ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS producer_source text NULL",
    "ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS failure_reason text NULL",
    "CREATE INDEX IF NOT EXISTS outbox_events_topic_pending_idx ON outbox_events (topic_key, created_at) WHERE status = 'pending'",
    "CREATE INDEX IF NOT EXISTS outbox_events_published_retention_idx ON outbox_events (published_at) WHERE status IN ('published', 'failed')"
  ],
  down: [
    "DROP INDEX IF EXISTS outbox_events_published_retention_idx",
    "DROP INDEX IF EXISTS outbox_events_topic_pending_idx",
    "ALTER TABLE outbox_events DROP COLUMN IF EXISTS failure_reason",
    "ALTER TABLE outbox_events DROP COLUMN IF EXISTS producer_source",
    "ALTER TABLE outbox_events DROP COLUMN IF EXISTS topic_key",
    "ALTER TABLE outbox_events DROP COLUMN IF EXISTS owning_slice",
    "ALTER TABLE outbox_events DROP COLUMN IF EXISTS event_group",
    "DROP TABLE IF EXISTS telegram_update_dedup",
    "DROP INDEX IF EXISTS auth_sessions_telegram_user_active_idx",
    "DROP INDEX IF EXISTS auth_sessions_account_active_idx",
    "DROP TABLE IF EXISTS auth_sessions"
  ]
};
