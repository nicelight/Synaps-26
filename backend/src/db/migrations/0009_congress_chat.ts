import type { SqlMigration } from "./types.js";

export const congressChatMigration: SqlMigration = {
  id: "0009_congress_chat",
  description: "Create congress chat and congress message tables.",
  owningSlices: ["congress-chat"],
  up: [
    `CREATE TABLE IF NOT EXISTS congress_chats (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      family_id uuid NOT NULL UNIQUE REFERENCES families(id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS congress_chat_messages (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      congress_chat_id uuid NOT NULL REFERENCES congress_chats(id) ON DELETE CASCADE,
      family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
      author_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      message_type text NOT NULL DEFAULT 'text' CHECK (message_type = 'text'),
      body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4096),
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    "CREATE INDEX IF NOT EXISTS congress_chat_messages_chat_created_idx ON congress_chat_messages (congress_chat_id, created_at DESC)",
    "CREATE INDEX IF NOT EXISTS congress_chat_messages_family_created_idx ON congress_chat_messages (family_id, created_at DESC)",
    `CREATE OR REPLACE FUNCTION congress_chats_require_active_family()
     RETURNS trigger
     LANGUAGE plpgsql
     AS $$
     BEGIN
       IF NOT EXISTS (
         SELECT 1
         FROM families
         WHERE id = NEW.family_id
           AND state = 'active'
       ) THEN
         RAISE EXCEPTION USING
           ERRCODE = '23514',
           MESSAGE = 'congress chat requires an active family';
       END IF;
       RETURN NEW;
     END;
     $$`,
    `CREATE TRIGGER congress_chats_require_active_family_before_write
     BEFORE INSERT OR UPDATE OF family_id ON congress_chats
     FOR EACH ROW
     EXECUTE FUNCTION congress_chats_require_active_family()`,
    `CREATE OR REPLACE FUNCTION congress_chat_messages_require_active_elder()
     RETURNS trigger
     LANGUAGE plpgsql
     AS $$
     BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM congress_chats cc
          JOIN families f ON f.id = cc.family_id
          WHERE cc.id = NEW.congress_chat_id
            AND cc.family_id = NEW.family_id
            AND f.state = 'active'
        ) THEN
          RAISE EXCEPTION USING
            ERRCODE = '23514',
            MESSAGE = 'congress message must match an active congress chat family';
        END IF;

       IF NOT EXISTS (
         SELECT 1
         FROM family_members
         WHERE family_id = NEW.family_id
           AND character_id = NEW.author_character_id
           AND state = 'active'
       ) THEN
         RAISE EXCEPTION USING
           ERRCODE = '23514',
           MESSAGE = 'congress message author must be an active family member';
       END IF;

       IF NOT EXISTS (
         SELECT 1
         FROM family_elders
         WHERE family_id = NEW.family_id
           AND character_id = NEW.author_character_id
           AND state = 'active'
       ) THEN
         RAISE EXCEPTION USING
           ERRCODE = '23514',
           MESSAGE = 'congress message author must be an active family elder';
       END IF;

       RETURN NEW;
     END;
     $$`,
    `CREATE TRIGGER congress_chat_messages_require_active_elder_before_write
     BEFORE INSERT OR UPDATE OF congress_chat_id, family_id, author_character_id ON congress_chat_messages
     FOR EACH ROW
     EXECUTE FUNCTION congress_chat_messages_require_active_elder()`
  ],
  down: [
    "DROP TRIGGER IF EXISTS congress_chat_messages_require_active_elder_before_write ON congress_chat_messages",
    "DROP FUNCTION IF EXISTS congress_chat_messages_require_active_elder()",
    "DROP TRIGGER IF EXISTS congress_chats_require_active_family_before_write ON congress_chats",
    "DROP FUNCTION IF EXISTS congress_chats_require_active_family()",
    "DROP INDEX IF EXISTS congress_chat_messages_family_created_idx",
    "DROP INDEX IF EXISTS congress_chat_messages_chat_created_idx",
    "DROP TABLE IF EXISTS congress_chat_messages",
    "DROP TABLE IF EXISTS congress_chats"
  ]
};
