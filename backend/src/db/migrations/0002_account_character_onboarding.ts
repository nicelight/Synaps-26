import type { SqlMigration } from "./types.js";

export const accountCharacterOnboardingMigration: SqlMigration = {
  id: "0002_account_character_onboarding",
  description: "Create account and character onboarding domain tables.",
  owningSlices: ["account-and-character-onboarding"],
  up: [
    `CREATE TABLE IF NOT EXISTS accounts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      telegram_user_id text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS characters (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      account_id uuid NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE,
      nickname text NOT NULL,
      gender text NOT NULL CHECK (gender IN ('male', 'female', 'bot')),
      avatar_url text NOT NULL,
      geo_consent_granted boolean NOT NULL DEFAULT false,
      starting_status_ref text,
      onboarding_completed boolean NOT NULL DEFAULT false,
      nickname_locked_after timestamptz NOT NULL,
      gender_locked_after timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    "CREATE INDEX IF NOT EXISTS characters_onboarding_completed_idx ON characters (onboarding_completed)",
    `CREATE TABLE IF NOT EXISTS character_skill_states (
      character_id uuid PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
      main_skill_set text NOT NULL DEFAULT 'wanderer' CHECK (main_skill_set = 'wanderer'),
      current_skill_set text NOT NULL DEFAULT 'wanderer' CHECK (current_skill_set = 'wanderer'),
      skill_set_choice_state text NOT NULL DEFAULT 'provisional' CHECK (skill_set_choice_state = 'provisional'),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`
  ],
  down: [
    "DROP TABLE IF EXISTS character_skill_states",
    "DROP INDEX IF EXISTS characters_onboarding_completed_idx",
    "DROP TABLE IF EXISTS characters",
    "DROP TABLE IF EXISTS accounts"
  ]
};
