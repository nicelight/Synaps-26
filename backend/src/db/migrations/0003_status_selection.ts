import type { SqlMigration } from "./types.js";

export const statusSelectionMigration: SqlMigration = {
  id: "0003_status_selection",
  description: "Create status selection topic and preset tables.",
  owningSlices: ["status-selection"],
  up: [
    `CREATE TABLE IF NOT EXISTS status_topics (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      key text NOT NULL UNIQUE CHECK (key IN ('school', 'students', 'party', 'hobbies', 'mutual_help', 'philosophy')),
      title text NOT NULL,
      sort_order integer NOT NULL,
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS status_presets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      topic_id uuid NOT NULL REFERENCES status_topics(id) ON DELETE RESTRICT,
      text text NOT NULL,
      sort_order integer NOT NULL,
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    "CREATE INDEX IF NOT EXISTS status_topics_active_sort_idx ON status_topics (is_active, sort_order)",
    "CREATE INDEX IF NOT EXISTS status_presets_topic_active_sort_idx ON status_presets (topic_id, is_active, sort_order)"
  ],
  down: [
    "DROP INDEX IF EXISTS status_presets_topic_active_sort_idx",
    "DROP INDEX IF EXISTS status_topics_active_sort_idx",
    "DROP TABLE IF EXISTS status_presets",
    "DROP TABLE IF EXISTS status_topics"
  ]
};
