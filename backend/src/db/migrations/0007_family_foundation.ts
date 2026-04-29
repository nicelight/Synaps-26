import type { SqlMigration } from "./types.js";

export const familyFoundationMigration: SqlMigration = {
  id: "0007_family_foundation",
  description: "Create family foundation families, members, elders and invites tables.",
  owningSlices: ["family-foundation"],
  up: [
    `CREATE TABLE IF NOT EXISTS families (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
      tag text NOT NULL UNIQUE CHECK (tag ~ '^[A-Z0-9]{3,8}$'),
      family_type text NOT NULL DEFAULT 'white' CHECK (family_type IN ('white', 'state')),
      color text NOT NULL DEFAULT 'white' CHECK (color IN ('white', 'state')),
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK ((family_type = 'state' AND color = 'state') OR (family_type = 'white' AND color = 'white'))
    )`,
    `CREATE TABLE IF NOT EXISTS family_members (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
      character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'leave_requested', 'left')),
      joined_at timestamptz NOT NULL DEFAULT now(),
      leave_requested_at timestamptz NULL,
      leave_after timestamptz NULL,
      left_at timestamptz NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (family_id, character_id),
      CHECK (leave_after IS NULL OR leave_requested_at IS NOT NULL),
      CHECK (left_at IS NULL OR state = 'left')
    )`,
    `CREATE TABLE IF NOT EXISTS family_elders (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
      character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'removed')),
      appointed_at timestamptz NOT NULL DEFAULT now(),
      removed_at timestamptz NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (family_id, character_id),
      CHECK (removed_at IS NULL OR state = 'removed')
    )`,
    `CREATE TABLE IF NOT EXISTS family_invites (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
      invited_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      invited_by_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'accepted', 'rejected', 'expired')),
      expires_at timestamptz NULL,
      responded_at timestamptz NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK (invited_character_id <> invited_by_character_id),
      CHECK (responded_at IS NULL OR state IN ('accepted', 'rejected', 'expired'))
    )`,
    "ALTER TABLE family_members ADD COLUMN IF NOT EXISTS leave_cancelled_at timestamptz NULL",
    "CREATE INDEX IF NOT EXISTS family_members_character_state_idx ON family_members (character_id, state)",
    "CREATE UNIQUE INDEX IF NOT EXISTS family_members_one_current_per_character_uidx ON family_members (character_id) WHERE state IN ('active', 'leave_requested')",
    "CREATE INDEX IF NOT EXISTS family_members_family_state_idx ON family_members (family_id, state)",
    "CREATE INDEX IF NOT EXISTS family_elders_family_state_idx ON family_elders (family_id, state)",
    "CREATE INDEX IF NOT EXISTS family_invites_family_state_idx ON family_invites (family_id, state)",
    "CREATE INDEX IF NOT EXISTS family_invites_invited_state_idx ON family_invites (invited_character_id, state)",
    "CREATE UNIQUE INDEX IF NOT EXISTS family_invites_one_pending_per_family_character_uidx ON family_invites (family_id, invited_character_id) WHERE state = 'pending'",
    `CREATE OR REPLACE FUNCTION family_elders_require_active_member()
     RETURNS trigger
     LANGUAGE plpgsql
     AS $$
     BEGIN
        IF NEW.state = 'active' AND NOT EXISTS (
          SELECT 1
          FROM family_members
          WHERE family_id = NEW.family_id
            AND character_id = NEW.character_id
            AND state = 'active'
       ) THEN
         RAISE EXCEPTION USING
           ERRCODE = '23514',
           MESSAGE = 'family elder must be an active member of the same family';
       END IF;
       RETURN NEW;
     END;
     $$`,
    `CREATE TRIGGER family_elders_require_active_member_before_write
     BEFORE INSERT OR UPDATE ON family_elders
     FOR EACH ROW
     EXECUTE FUNCTION family_elders_require_active_member()`,
    `CREATE OR REPLACE FUNCTION family_members_preserve_elder_membership()
     RETURNS trigger
     LANGUAGE plpgsql
     AS $$
     BEGIN
       IF TG_OP = 'DELETE' THEN
          IF EXISTS (
            SELECT 1
            FROM family_elders
            WHERE family_id = OLD.family_id
              AND character_id = OLD.character_id
              AND state = 'active'
          ) THEN
           RAISE EXCEPTION USING
             ERRCODE = '23514',
             MESSAGE = 'family member with elder row must remain active in the same family';
         END IF;
         RETURN OLD;
       END IF;

       IF NEW.family_id IS DISTINCT FROM OLD.family_id
          OR NEW.character_id IS DISTINCT FROM OLD.character_id
          OR NEW.state <> 'active' THEN
          IF EXISTS (
            SELECT 1
            FROM family_elders
            WHERE family_id = OLD.family_id
              AND character_id = OLD.character_id
              AND state = 'active'
          ) THEN
           RAISE EXCEPTION USING
             ERRCODE = '23514',
             MESSAGE = 'family member with elder row must remain active in the same family';
         END IF;
       END IF;
       RETURN NEW;
     END;
     $$`,
    `CREATE TRIGGER family_members_preserve_elder_membership_before_change
     BEFORE UPDATE OF family_id, character_id, state OR DELETE ON family_members
     FOR EACH ROW
     WHEN (OLD.state = 'active')
     EXECUTE FUNCTION family_members_preserve_elder_membership()`
  ],
  down: [
    "DROP TRIGGER IF EXISTS family_members_preserve_elder_membership_before_change ON family_members",
    "DROP FUNCTION IF EXISTS family_members_preserve_elder_membership()",
    "DROP TRIGGER IF EXISTS family_elders_require_active_member_before_write ON family_elders",
    "DROP FUNCTION IF EXISTS family_elders_require_active_member()",
    "DROP INDEX IF EXISTS family_invites_one_pending_per_family_character_uidx",
    "DROP INDEX IF EXISTS family_invites_invited_state_idx",
    "DROP INDEX IF EXISTS family_invites_family_state_idx",
    "DROP INDEX IF EXISTS family_elders_family_state_idx",
    "DROP INDEX IF EXISTS family_members_family_state_idx",
    "DROP INDEX IF EXISTS family_members_one_current_per_character_uidx",
    "DROP INDEX IF EXISTS family_members_character_state_idx",
    "DROP TABLE IF EXISTS family_invites",
    "ALTER TABLE family_members DROP COLUMN IF EXISTS leave_cancelled_at",
    "DROP TABLE IF EXISTS family_elders",
    "DROP TABLE IF EXISTS family_members",
    "DROP TABLE IF EXISTS families"
  ]
};
