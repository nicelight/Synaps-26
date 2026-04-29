import type { SqlMigration } from "./types.js";

export const familyGovernanceMigration: SqlMigration = {
  id: "0008_family_governance",
  description: "Create family governance votes and ballots tables.",
  owningSlices: ["family-governance"],
  up: [
    `CREATE TABLE IF NOT EXISTS family_votes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
      proposed_by_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      decision_type text NOT NULL CHECK (decision_type IN ('normal_decision', 'remove_member', 'remove_elder', 'restore_elder')),
      target_character_id uuid NULL REFERENCES characters(id) ON DELETE RESTRICT,
      state text NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'approved', 'rejected', 'blocked')),
      threshold integer NOT NULL CHECK (threshold BETWEEN 1 AND 5),
      eligible_elder_character_ids uuid[] NOT NULL,
      blocked_reason text NULL,
      resolved_at timestamptz NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK (cardinality(eligible_elder_character_ids) <= 5),
      CHECK (blocked_reason IS NULL OR state = 'blocked'),
      CHECK (resolved_at IS NULL OR state IN ('approved', 'rejected', 'blocked')),
      CHECK ((decision_type IN ('remove_member', 'remove_elder', 'restore_elder') AND target_character_id IS NOT NULL) OR decision_type = 'normal_decision')
    )`,
    `CREATE TABLE IF NOT EXISTS family_vote_ballots (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      vote_id uuid NOT NULL REFERENCES family_votes(id) ON DELETE CASCADE,
      family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
      elder_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      choice text NOT NULL CHECK (choice IN ('yes', 'no')),
      cast_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (vote_id, elder_character_id)
    )`,
    "CREATE INDEX IF NOT EXISTS family_votes_family_state_idx ON family_votes (family_id, state)",
    "CREATE INDEX IF NOT EXISTS family_votes_family_created_idx ON family_votes (family_id, created_at DESC)",
    "CREATE INDEX IF NOT EXISTS family_vote_ballots_vote_idx ON family_vote_ballots (vote_id)",
    `CREATE OR REPLACE FUNCTION family_votes_restore_target_is_removed_elder()
     RETURNS trigger
     LANGUAGE plpgsql
     AS $$
     BEGIN
       IF NEW.decision_type = 'restore_elder' AND NOT EXISTS (
         SELECT 1
         FROM family_elders
         WHERE family_id = NEW.family_id
           AND character_id = NEW.target_character_id
           AND state = 'removed'
       ) THEN
         RAISE EXCEPTION USING
           ERRCODE = '23514',
           MESSAGE = 'restore elder vote target must be a removed elder of the same family';
       END IF;
       RETURN NEW;
     END;
     $$`,
    `CREATE TRIGGER family_votes_restore_target_is_removed_elder_before_write
     BEFORE INSERT OR UPDATE OF decision_type, family_id, target_character_id ON family_votes
     FOR EACH ROW
     EXECUTE FUNCTION family_votes_restore_target_is_removed_elder()`,
    `CREATE OR REPLACE FUNCTION family_vote_ballots_match_vote_family()
     RETURNS trigger
     LANGUAGE plpgsql
     AS $$
     BEGIN
       IF NOT EXISTS (
         SELECT 1
         FROM family_votes
         WHERE id = NEW.vote_id
           AND family_id = NEW.family_id
       ) THEN
         RAISE EXCEPTION USING
           ERRCODE = '23514',
           MESSAGE = 'family vote ballot must match the vote family';
       END IF;
       RETURN NEW;
     END;
     $$`,
    `CREATE TRIGGER family_vote_ballots_match_vote_family_before_write
     BEFORE INSERT OR UPDATE OF vote_id, family_id ON family_vote_ballots
     FOR EACH ROW
     EXECUTE FUNCTION family_vote_ballots_match_vote_family()`
  ],
  down: [
    "DROP TRIGGER IF EXISTS family_vote_ballots_match_vote_family_before_write ON family_vote_ballots",
    "DROP FUNCTION IF EXISTS family_vote_ballots_match_vote_family()",
    "DROP TRIGGER IF EXISTS family_votes_restore_target_is_removed_elder_before_write ON family_votes",
    "DROP FUNCTION IF EXISTS family_votes_restore_target_is_removed_elder()",
    "DROP INDEX IF EXISTS family_vote_ballots_vote_idx",
    "DROP INDEX IF EXISTS family_votes_family_created_idx",
    "DROP INDEX IF EXISTS family_votes_family_state_idx",
    "DROP TABLE IF EXISTS family_vote_ballots",
    "DROP TABLE IF EXISTS family_votes"
  ]
};
