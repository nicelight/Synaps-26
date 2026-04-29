import type { SqlMigration } from "./types.js";

export const moderationAndSafetyMigration: SqlMigration = {
  id: "0010_moderation_and_safety",
  description: "Create moderation reports, character blocks and case grant foundation tables.",
  owningSlices: ["moderation-and-safety"],
  up: [
    `CREATE TABLE IF NOT EXISTS reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      reporter_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      target_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      reason_code text NOT NULL CHECK (reason_code IN ('harassment', 'spam', 'unsafe_behavior', 'underage_safety', 'other')),
      description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 2000),
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'rejected')),
      conversation_type text NULL CHECK (conversation_type IN ('glade', 'whisper', 'district', 'congress')),
      conversation_id uuid NULL,
      message_id uuid NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK (reporter_character_id <> target_character_id)
    )`,
    "CREATE INDEX IF NOT EXISTS reports_status_created_idx ON reports (status, created_at DESC)",
    "CREATE INDEX IF NOT EXISTS reports_reporter_created_idx ON reports (reporter_character_id, created_at DESC)",
    "CREATE INDEX IF NOT EXISTS reports_target_created_idx ON reports (target_character_id, created_at DESC)",
    `CREATE TABLE IF NOT EXISTS character_blocks (
      blocker_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      blocked_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'removed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      removed_at timestamptz NULL,
      PRIMARY KEY (blocker_character_id, blocked_character_id),
      CHECK (blocker_character_id <> blocked_character_id),
      CHECK ((state = 'active' AND removed_at IS NULL) OR (state = 'removed' AND removed_at IS NOT NULL))
    )`,
    "CREATE INDEX IF NOT EXISTS character_blocks_blocked_active_idx ON character_blocks (blocked_character_id) WHERE state = 'active'",
    `CREATE TABLE IF NOT EXISTS moderation_case_grants (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      report_id uuid NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      actor_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
      actor_role text NOT NULL CHECK (actor_role IN ('moderator', 'admin', 'super_admin')),
      grant_type text NOT NULL DEFAULT 'report_context' CHECK (grant_type IN ('report_context', 'compliance_export')),
      reason_code text NOT NULL CHECK (char_length(reason_code) BETWEEN 1 AND 80),
      conversation_type text NOT NULL CHECK (conversation_type IN ('glade', 'whisper', 'district', 'congress')),
      conversation_ids uuid[] NOT NULL DEFAULT '{}',
      participant_ids uuid[] NOT NULL DEFAULT '{}',
      message_from timestamptz NOT NULL,
      message_to timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      CHECK (cardinality(conversation_ids) > 0 OR cardinality(participant_ids) > 0),
      CHECK (message_to > message_from),
      CHECK (expires_at > created_at)
    )`,
    `CREATE OR REPLACE FUNCTION moderation_case_grants_validate_report_scope()
     RETURNS trigger AS $$
     DECLARE
       report_scope record;
     BEGIN
       IF NEW.grant_type <> 'report_context' THEN
         RETURN NEW;
       END IF;

       SELECT reporter_character_id, target_character_id, status, conversation_type, conversation_id
       INTO report_scope
       FROM reports
       WHERE id = NEW.report_id;

       IF report_scope.status NOT IN ('open', 'reviewing') THEN
         RAISE EXCEPTION 'report context grant requires an open report';
       END IF;

       IF cardinality(NEW.conversation_ids) > 0 AND (
         report_scope.conversation_id IS NULL
         OR NEW.conversation_type IS DISTINCT FROM report_scope.conversation_type
         OR EXISTS (SELECT 1 FROM unnest(NEW.conversation_ids) AS conversation_id WHERE conversation_id <> report_scope.conversation_id)
       ) THEN
         RAISE EXCEPTION 'report context grant conversation scope must match report evidence';
       END IF;

       IF EXISTS (
         SELECT 1
         FROM unnest(NEW.participant_ids) AS participant_id
         WHERE participant_id <> report_scope.reporter_character_id
           AND participant_id <> report_scope.target_character_id
       ) THEN
         RAISE EXCEPTION 'report context grant participant scope must match report evidence';
       END IF;

       IF NEW.expires_at > NEW.created_at + interval '24 hours' THEN
         RAISE EXCEPTION 'report context grant expiry exceeds maximum ttl';
       END IF;

       RETURN NEW;
     END;
     $$ LANGUAGE plpgsql`,
    `CREATE TRIGGER moderation_case_grants_validate_report_scope_before_write
     BEFORE INSERT OR UPDATE ON moderation_case_grants
     FOR EACH ROW EXECUTE FUNCTION moderation_case_grants_validate_report_scope()`,
    "CREATE INDEX IF NOT EXISTS moderation_case_grants_report_expiry_idx ON moderation_case_grants (report_id, expires_at)",
    "CREATE INDEX IF NOT EXISTS moderation_case_grants_actor_created_idx ON moderation_case_grants (actor_account_id, created_at DESC)"
  ],
  down: [
    "DROP INDEX IF EXISTS moderation_case_grants_actor_created_idx",
    "DROP INDEX IF EXISTS moderation_case_grants_report_expiry_idx",
    "DROP TRIGGER IF EXISTS moderation_case_grants_validate_report_scope_before_write ON moderation_case_grants",
    "DROP FUNCTION IF EXISTS moderation_case_grants_validate_report_scope()",
    "DROP TABLE IF EXISTS moderation_case_grants",
    "DROP INDEX IF EXISTS character_blocks_blocked_active_idx",
    "DROP TABLE IF EXISTS character_blocks",
    "DROP INDEX IF EXISTS reports_target_created_idx",
    "DROP INDEX IF EXISTS reports_reporter_created_idx",
    "DROP INDEX IF EXISTS reports_status_created_idx",
    "DROP TABLE IF EXISTS reports"
  ]
};
