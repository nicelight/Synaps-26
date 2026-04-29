import type { SqlMigration } from "./types.js";

export const localMinigameFoundationMigration: SqlMigration = {
  id: "0006_local_minigame_foundation",
  description: "Create local mini-game foundation definitions, rooms, participants and sessions without gameplay or rewards.",
  owningSlices: ["local-minigame-foundation"],
  up: [
    `CREATE TABLE IF NOT EXISTS mini_game_definitions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      key text NOT NULL UNIQUE CHECK (key ~ '^[a-z][a-z0-9_-]{2,39}$'),
      name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
      min_participants integer NOT NULL CHECK (min_participants > 0),
      max_participants integer NOT NULL CHECK (max_participants >= min_participants),
      requires_social_spot boolean NOT NULL DEFAULT false,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS mini_game_rooms (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      definition_id uuid NOT NULL REFERENCES mini_game_definitions(id) ON DELETE RESTRICT,
      host_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      state text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'started', 'cancelled', 'expired')),
      capacity integer NOT NULL CHECK (capacity > 0),
      spot_id uuid NULL REFERENCES spots(id) ON DELETE RESTRICT,
      created_at timestamptz NOT NULL DEFAULT now(),
      expires_at timestamptz NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK (expires_at IS NULL OR expires_at > created_at)
    )`,
    `CREATE TABLE IF NOT EXISTS mini_game_participants (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      room_id uuid NOT NULL REFERENCES mini_game_rooms(id) ON DELETE CASCADE,
      character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      state text NOT NULL DEFAULT 'joined' CHECK (state IN ('joined', 'left')),
      trust_warning text NOT NULL DEFAULT 'none' CHECK (trust_warning IN ('none', 'restricted', 'review_required')),
      joined_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (room_id, character_id)
    )`,
    `CREATE TABLE IF NOT EXISTS mini_game_sessions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      room_id uuid NOT NULL UNIQUE REFERENCES mini_game_rooms(id) ON DELETE RESTRICT,
      definition_id uuid NOT NULL REFERENCES mini_game_definitions(id) ON DELETE RESTRICT,
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'completed', 'cancelled')),
      started_at timestamptz NOT NULL DEFAULT now(),
      ended_at timestamptz NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK (ended_at IS NULL OR ended_at >= started_at)
    )`,
    "CREATE INDEX IF NOT EXISTS mini_game_definitions_active_idx ON mini_game_definitions (active)",
    "CREATE INDEX IF NOT EXISTS mini_game_rooms_definition_state_idx ON mini_game_rooms (definition_id, state)",
    "CREATE INDEX IF NOT EXISTS mini_game_rooms_host_character_idx ON mini_game_rooms (host_character_id)",
    "CREATE INDEX IF NOT EXISTS mini_game_rooms_spot_idx ON mini_game_rooms (spot_id)",
    "CREATE INDEX IF NOT EXISTS mini_game_participants_character_idx ON mini_game_participants (character_id)",
    "CREATE INDEX IF NOT EXISTS mini_game_sessions_definition_state_idx ON mini_game_sessions (definition_id, state)"
  ],
  down: [
    "DROP INDEX IF EXISTS mini_game_sessions_definition_state_idx",
    "DROP INDEX IF EXISTS mini_game_participants_character_idx",
    "DROP INDEX IF EXISTS mini_game_rooms_spot_idx",
    "DROP INDEX IF EXISTS mini_game_rooms_host_character_idx",
    "DROP INDEX IF EXISTS mini_game_rooms_definition_state_idx",
    "DROP INDEX IF EXISTS mini_game_definitions_active_idx",
    "DROP TABLE IF EXISTS mini_game_sessions",
    "DROP TABLE IF EXISTS mini_game_participants",
    "DROP TABLE IF EXISTS mini_game_rooms",
    "DROP TABLE IF EXISTS mini_game_definitions"
  ]
};
