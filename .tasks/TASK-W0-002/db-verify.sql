CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY,
      description text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
CREATE TABLE IF NOT EXISTS operation_log (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      actor_id text NOT NULL,
      operation_type text NOT NULL,
      operation_id text NOT NULL,
      request_hash text NOT NULL,
      result_ref text,
      status text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (actor_id, operation_type, operation_id)
    );
CREATE INDEX IF NOT EXISTS operation_log_created_at_idx ON operation_log (created_at);
CREATE TABLE IF NOT EXISTS outbox_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      event_type text NOT NULL,
      aggregate_type text NOT NULL,
      aggregate_id text NOT NULL,
      payload jsonb NOT NULL,
      status text NOT NULL DEFAULT 'pending',
      created_at timestamptz NOT NULL DEFAULT now(),
      published_at timestamptz
    );
CREATE INDEX IF NOT EXISTS outbox_events_status_created_at_idx ON outbox_events (status, created_at);
CREATE TABLE IF NOT EXISTS accounts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      telegram_user_id text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
CREATE TABLE IF NOT EXISTS characters (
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
    );
CREATE INDEX IF NOT EXISTS characters_onboarding_completed_idx ON characters (onboarding_completed);
CREATE TABLE IF NOT EXISTS character_skill_states (
      character_id uuid PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
      main_skill_set text NOT NULL DEFAULT 'wanderer' CHECK (main_skill_set = 'wanderer'),
      current_skill_set text NOT NULL DEFAULT 'wanderer' CHECK (current_skill_set = 'wanderer'),
      skill_set_choice_state text NOT NULL DEFAULT 'provisional' CHECK (skill_set_choice_state = 'provisional'),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
CREATE TABLE IF NOT EXISTS status_topics (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      key text NOT NULL UNIQUE CHECK (key IN ('school', 'students', 'party', 'hobbies', 'mutual_help', 'philosophy')),
      title text NOT NULL,
      sort_order integer NOT NULL,
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
CREATE TABLE IF NOT EXISTS status_presets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      topic_id uuid NOT NULL REFERENCES status_topics(id) ON DELETE RESTRICT,
      text text NOT NULL,
      sort_order integer NOT NULL,
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
CREATE INDEX IF NOT EXISTS status_topics_active_sort_idx ON status_topics (is_active, sort_order);
CREATE INDEX IF NOT EXISTS status_presets_topic_active_sort_idx ON status_presets (topic_id, is_active, sort_order);
CREATE TABLE IF NOT EXISTS cities (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL,
      slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'disabled')),
      disabled_at timestamptz NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK ((state = 'active' AND disabled_at IS NULL) OR (state = 'disabled' AND disabled_at IS NOT NULL))
    );
CREATE TABLE IF NOT EXISTS geo_zones (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      city_id uuid NOT NULL REFERENCES cities(id) ON DELETE RESTRICT,
      zone_kind text NOT NULL CHECK (zone_kind IN ('district', 'spot')),
      name text NOT NULL,
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'disabled')),
      geometry geometry(Geometry, 4326) NULL,
      disabled_at timestamptz NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK ((state = 'active' AND disabled_at IS NULL) OR (state = 'disabled' AND disabled_at IS NOT NULL)),
      CHECK (geometry IS NULL OR ST_IsValid(geometry)),
      CHECK (zone_kind <> 'district' OR (geometry IS NOT NULL AND GeometryType(geometry) IN ('POLYGON', 'MULTIPOLYGON'))),
      CHECK (zone_kind <> 'spot' OR geometry IS NULL),
      UNIQUE (id, zone_kind)
    );
CREATE TABLE IF NOT EXISTS districts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      geo_zone_id uuid NOT NULL UNIQUE,
      zone_kind text NOT NULL DEFAULT 'district' CHECK (zone_kind = 'district'),
      district_code text NOT NULL UNIQUE CHECK (district_code ~ '^[A-Z0-9_-]{2,32}$'),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (geo_zone_id, zone_kind) REFERENCES geo_zones(id, zone_kind) ON DELETE RESTRICT
    );
CREATE TABLE IF NOT EXISTS spots (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      geo_zone_id uuid NOT NULL UNIQUE,
      zone_kind text NOT NULL DEFAULT 'spot' CHECK (zone_kind = 'spot'),
      spot_kind text NOT NULL CHECK (spot_kind IN ('social', 'trash', 'other')),
      short_code text NOT NULL UNIQUE CHECK (short_code ~ '^[A-Z]{3}[0-9]?$'),
      description text NOT NULL DEFAULT '',
      center geography(Point, 4326) NOT NULL,
      radius_meters numeric(10, 2) NOT NULL CHECK (radius_meters > 0),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (geo_zone_id, zone_kind) REFERENCES geo_zones(id, zone_kind) ON DELETE RESTRICT
    );
CREATE INDEX IF NOT EXISTS geo_zones_city_kind_state_idx ON geo_zones (city_id, zone_kind, state);
CREATE INDEX IF NOT EXISTS geo_zones_geometry_gix ON geo_zones USING GIST (geometry);
CREATE INDEX IF NOT EXISTS spots_kind_short_code_idx ON spots (spot_kind, short_code);
CREATE INDEX IF NOT EXISTS spots_center_gix ON spots USING GIST (center);
ALTER TABLE districts ADD CONSTRAINT districts_id_geo_zone_id_unique UNIQUE (id, geo_zone_id);
CREATE TABLE IF NOT EXISTS district_chats (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      district_id uuid NOT NULL UNIQUE,
      geo_zone_id uuid NOT NULL,
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (district_id, geo_zone_id) REFERENCES districts(id, geo_zone_id) ON DELETE RESTRICT
    );
CREATE OR REPLACE FUNCTION reject_inactive_district_chat()
      RETURNS trigger AS $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM districts
          INNER JOIN geo_zones ON geo_zones.id = districts.geo_zone_id
          WHERE districts.id = NEW.district_id
            AND districts.geo_zone_id = NEW.geo_zone_id
            AND geo_zones.zone_kind = 'district'
            AND geo_zones.state = 'active'
        ) THEN
          RAISE EXCEPTION 'district_chats requires an active district GeoZone'
            USING ERRCODE = '23514';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
CREATE TRIGGER district_chats_reject_inactive_district_before_write
      BEFORE INSERT OR UPDATE OF district_id, geo_zone_id ON district_chats
      FOR EACH ROW
      EXECUTE FUNCTION reject_inactive_district_chat();
INSERT INTO district_chats (district_id, geo_zone_id)
      SELECT districts.id, districts.geo_zone_id
      FROM districts
      INNER JOIN geo_zones ON geo_zones.id = districts.geo_zone_id
      WHERE geo_zones.zone_kind = 'district' AND geo_zones.state = 'active'
      ON CONFLICT (district_id) DO NOTHING;
CREATE OR REPLACE FUNCTION ensure_active_district_chat()
      RETURNS trigger AS $$
      BEGIN
        INSERT INTO district_chats (district_id, geo_zone_id)
          SELECT NEW.id, NEW.geo_zone_id
          FROM geo_zones
          WHERE geo_zones.id = NEW.geo_zone_id
            AND geo_zones.zone_kind = 'district'
            AND geo_zones.state = 'active'
          ON CONFLICT (district_id) DO NOTHING;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
CREATE TRIGGER districts_ensure_active_chat_after_write
      AFTER INSERT OR UPDATE OF geo_zone_id ON districts
      FOR EACH ROW
      EXECUTE FUNCTION ensure_active_district_chat();
CREATE OR REPLACE FUNCTION ensure_active_district_chats_for_geo_zone()
      RETURNS trigger AS $$
      BEGIN
        IF NEW.zone_kind = 'district' AND NEW.state = 'active' THEN
          INSERT INTO district_chats (district_id, geo_zone_id)
            SELECT districts.id, districts.geo_zone_id
            FROM districts
            WHERE districts.geo_zone_id = NEW.id
            ON CONFLICT (district_id) DO NOTHING;
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
CREATE TRIGGER geo_zones_ensure_active_district_chats_after_write
      AFTER INSERT OR UPDATE OF state ON geo_zones
      FOR EACH ROW
      EXECUTE FUNCTION ensure_active_district_chats_for_geo_zone();
CREATE INDEX IF NOT EXISTS district_chats_geo_zone_idx ON district_chats (geo_zone_id);
CREATE INDEX IF NOT EXISTS district_chats_created_at_idx ON district_chats (created_at);
CREATE TABLE IF NOT EXISTS mini_game_definitions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      key text NOT NULL UNIQUE CHECK (key ~ '^[a-z][a-z0-9_-]{2,39}$'),
      name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
      min_participants integer NOT NULL CHECK (min_participants > 0),
      max_participants integer NOT NULL CHECK (max_participants >= min_participants),
      requires_social_spot boolean NOT NULL DEFAULT false,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
CREATE TABLE IF NOT EXISTS mini_game_rooms (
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
    );
CREATE TABLE IF NOT EXISTS mini_game_participants (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      room_id uuid NOT NULL REFERENCES mini_game_rooms(id) ON DELETE CASCADE,
      character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      state text NOT NULL DEFAULT 'joined' CHECK (state IN ('joined', 'left')),
      trust_warning text NOT NULL DEFAULT 'none' CHECK (trust_warning IN ('none', 'restricted', 'review_required')),
      joined_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (room_id, character_id)
    );
CREATE TABLE IF NOT EXISTS mini_game_sessions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      room_id uuid NOT NULL UNIQUE REFERENCES mini_game_rooms(id) ON DELETE RESTRICT,
      definition_id uuid NOT NULL REFERENCES mini_game_definitions(id) ON DELETE RESTRICT,
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'completed', 'cancelled')),
      started_at timestamptz NOT NULL DEFAULT now(),
      ended_at timestamptz NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK (ended_at IS NULL OR ended_at >= started_at)
    );
CREATE INDEX IF NOT EXISTS mini_game_definitions_active_idx ON mini_game_definitions (active);
CREATE INDEX IF NOT EXISTS mini_game_rooms_definition_state_idx ON mini_game_rooms (definition_id, state);
CREATE INDEX IF NOT EXISTS mini_game_rooms_host_character_idx ON mini_game_rooms (host_character_id);
CREATE INDEX IF NOT EXISTS mini_game_rooms_spot_idx ON mini_game_rooms (spot_id);
CREATE INDEX IF NOT EXISTS mini_game_participants_character_idx ON mini_game_participants (character_id);
CREATE INDEX IF NOT EXISTS mini_game_sessions_definition_state_idx ON mini_game_sessions (definition_id, state);
CREATE TABLE IF NOT EXISTS families (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
      tag text NOT NULL UNIQUE CHECK (tag ~ '^[A-Z0-9]{3,8}$'),
      family_type text NOT NULL DEFAULT 'white' CHECK (family_type IN ('white', 'state')),
      color text NOT NULL DEFAULT 'white' CHECK (color IN ('white', 'state')),
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK ((family_type = 'state' AND color = 'state') OR (family_type = 'white' AND color = 'white'))
    );
CREATE TABLE IF NOT EXISTS family_members (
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
    );
CREATE TABLE IF NOT EXISTS family_elders (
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
    );
CREATE TABLE IF NOT EXISTS family_invites (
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
    );
ALTER TABLE family_members ADD COLUMN IF NOT EXISTS leave_cancelled_at timestamptz NULL;
CREATE INDEX IF NOT EXISTS family_members_character_state_idx ON family_members (character_id, state);
CREATE UNIQUE INDEX IF NOT EXISTS family_members_one_current_per_character_uidx ON family_members (character_id) WHERE state IN ('active', 'leave_requested');
CREATE INDEX IF NOT EXISTS family_members_family_state_idx ON family_members (family_id, state);
CREATE INDEX IF NOT EXISTS family_elders_family_state_idx ON family_elders (family_id, state);
CREATE INDEX IF NOT EXISTS family_invites_family_state_idx ON family_invites (family_id, state);
CREATE INDEX IF NOT EXISTS family_invites_invited_state_idx ON family_invites (invited_character_id, state);
CREATE UNIQUE INDEX IF NOT EXISTS family_invites_one_pending_per_family_character_uidx ON family_invites (family_id, invited_character_id) WHERE state = 'pending';
CREATE OR REPLACE FUNCTION family_elders_require_active_member()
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
     $$;
CREATE TRIGGER family_elders_require_active_member_before_write
     BEFORE INSERT OR UPDATE ON family_elders
     FOR EACH ROW
     EXECUTE FUNCTION family_elders_require_active_member();
CREATE OR REPLACE FUNCTION family_members_preserve_elder_membership()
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
     $$;
CREATE TRIGGER family_members_preserve_elder_membership_before_change
     BEFORE UPDATE OF family_id, character_id, state OR DELETE ON family_members
     FOR EACH ROW
     WHEN (OLD.state = 'active')
     EXECUTE FUNCTION family_members_preserve_elder_membership();
CREATE TABLE IF NOT EXISTS family_votes (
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
    );
CREATE TABLE IF NOT EXISTS family_vote_ballots (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      vote_id uuid NOT NULL REFERENCES family_votes(id) ON DELETE CASCADE,
      family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
      elder_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      choice text NOT NULL CHECK (choice IN ('yes', 'no')),
      cast_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (vote_id, elder_character_id)
    );
CREATE INDEX IF NOT EXISTS family_votes_family_state_idx ON family_votes (family_id, state);
CREATE INDEX IF NOT EXISTS family_votes_family_created_idx ON family_votes (family_id, created_at DESC);
CREATE INDEX IF NOT EXISTS family_vote_ballots_vote_idx ON family_vote_ballots (vote_id);
CREATE OR REPLACE FUNCTION family_votes_restore_target_is_removed_elder()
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
     $$;
CREATE TRIGGER family_votes_restore_target_is_removed_elder_before_write
     BEFORE INSERT OR UPDATE OF decision_type, family_id, target_character_id ON family_votes
     FOR EACH ROW
     EXECUTE FUNCTION family_votes_restore_target_is_removed_elder();
CREATE OR REPLACE FUNCTION family_vote_ballots_match_vote_family()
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
     $$;
CREATE TRIGGER family_vote_ballots_match_vote_family_before_write
     BEFORE INSERT OR UPDATE OF vote_id, family_id ON family_vote_ballots
     FOR EACH ROW
     EXECUTE FUNCTION family_vote_ballots_match_vote_family();
CREATE TABLE IF NOT EXISTS congress_chats (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      family_id uuid NOT NULL UNIQUE REFERENCES families(id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
CREATE TABLE IF NOT EXISTS congress_chat_messages (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      congress_chat_id uuid NOT NULL REFERENCES congress_chats(id) ON DELETE CASCADE,
      family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
      author_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
      message_type text NOT NULL DEFAULT 'text' CHECK (message_type = 'text'),
      body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4096),
      created_at timestamptz NOT NULL DEFAULT now()
    );
CREATE INDEX IF NOT EXISTS congress_chat_messages_chat_created_idx ON congress_chat_messages (congress_chat_id, created_at DESC);
CREATE INDEX IF NOT EXISTS congress_chat_messages_family_created_idx ON congress_chat_messages (family_id, created_at DESC);
CREATE OR REPLACE FUNCTION congress_chats_require_active_family()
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
     $$;
CREATE TRIGGER congress_chats_require_active_family_before_write
     BEFORE INSERT OR UPDATE OF family_id ON congress_chats
     FOR EACH ROW
     EXECUTE FUNCTION congress_chats_require_active_family();
CREATE OR REPLACE FUNCTION congress_chat_messages_require_active_elder()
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
     $$;
CREATE TRIGGER congress_chat_messages_require_active_elder_before_write
     BEFORE INSERT OR UPDATE OF congress_chat_id, family_id, author_character_id ON congress_chat_messages
     FOR EACH ROW
     EXECUTE FUNCTION congress_chat_messages_require_active_elder();
CREATE TABLE IF NOT EXISTS reports (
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
    );
CREATE INDEX IF NOT EXISTS reports_status_created_idx ON reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS reports_reporter_created_idx ON reports (reporter_character_id, created_at DESC);
CREATE INDEX IF NOT EXISTS reports_target_created_idx ON reports (target_character_id, created_at DESC);
CREATE TABLE IF NOT EXISTS character_blocks (
      blocker_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      blocked_character_id uuid NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      state text NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'removed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      removed_at timestamptz NULL,
      PRIMARY KEY (blocker_character_id, blocked_character_id),
      CHECK (blocker_character_id <> blocked_character_id),
      CHECK ((state = 'active' AND removed_at IS NULL) OR (state = 'removed' AND removed_at IS NOT NULL))
    );
CREATE INDEX IF NOT EXISTS character_blocks_blocked_active_idx ON character_blocks (blocked_character_id) WHERE state = 'active';
CREATE TABLE IF NOT EXISTS moderation_case_grants (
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
    );
CREATE OR REPLACE FUNCTION moderation_case_grants_validate_report_scope()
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
     $$ LANGUAGE plpgsql;
CREATE TRIGGER moderation_case_grants_validate_report_scope_before_write
     BEFORE INSERT OR UPDATE ON moderation_case_grants
     FOR EACH ROW EXECUTE FUNCTION moderation_case_grants_validate_report_scope();
CREATE INDEX IF NOT EXISTS moderation_case_grants_report_expiry_idx ON moderation_case_grants (report_id, expires_at);
CREATE INDEX IF NOT EXISTS moderation_case_grants_actor_created_idx ON moderation_case_grants (actor_account_id, created_at DESC);
CREATE TABLE IF NOT EXISTS audit_events (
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
    );
CREATE INDEX IF NOT EXISTS audit_events_actor_created_at_idx ON audit_events (actor_account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_action_created_at_idx ON audit_events (action, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_reason_created_at_idx ON audit_events (reason_code, created_at DESC) WHERE reason_code IS NOT NULL;
CREATE TABLE IF NOT EXISTS auth_sessions (
      session_id text PRIMARY KEY,
      account_id text NOT NULL,
      telegram_user_id text NOT NULL,
      created_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      absolute_expires_at timestamptz NOT NULL,
      revoked_at timestamptz NULL,
      CHECK (expires_at > created_at),
      CHECK (absolute_expires_at > created_at)
    );
CREATE INDEX IF NOT EXISTS auth_sessions_account_active_idx ON auth_sessions (account_id, expires_at) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS auth_sessions_telegram_user_active_idx ON auth_sessions (telegram_user_id, expires_at) WHERE revoked_at IS NULL;
CREATE TABLE IF NOT EXISTS telegram_update_dedup (
      id boolean PRIMARY KEY DEFAULT true CHECK (id),
      highest_processed_update_id bigint NOT NULL CHECK (highest_processed_update_id >= 0),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS event_group text NULL;
ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS owning_slice text NULL;
ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS topic_key text NULL;
ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS producer_source text NULL;
ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS failure_reason text NULL;
CREATE INDEX IF NOT EXISTS outbox_events_topic_pending_idx ON outbox_events (topic_key, created_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS outbox_events_published_retention_idx ON outbox_events (published_at) WHERE status IN ('published', 'failed');
INSERT INTO families (id, name, tag, family_type, color, state) VALUES ('00000000-0000-4000-8000-000000000008', 'Stale State', 'STATE', 'white', 'white', 'active');
INSERT INTO families (id, name, tag, family_type, color, state)
VALUES ('00000000-0000-4000-8000-000000000009', 'Государство', 'STATE', 'state', 'state', 'active')
ON CONFLICT (tag) DO UPDATE SET
  id = EXCLUDED.id,
  name = EXCLUDED.name,
  family_type = EXCLUDED.family_type,
  color = EXCLUDED.color,
  state = EXCLUDED.state,
  updated_at = now()
WHERE families.id IS DISTINCT FROM EXCLUDED.id
   OR families.name IS DISTINCT FROM EXCLUDED.name
   OR families.family_type IS DISTINCT FROM EXCLUDED.family_type
   OR families.color IS DISTINCT FROM EXCLUDED.color
   OR families.state IS DISTINCT FROM EXCLUDED.state;
DO $$
  DECLARE
    city_id uuid;
    district_zone_id uuid;
    disabled_district_zone_id uuid;
    spot_zone_id uuid;
    smoke_district_id uuid;
    disabled_district_id uuid;
    district_chat_count integer;
    account_1_id uuid;
    account_2_id uuid;
    account_3_id uuid;
    family_1_id uuid;
    family_2_id uuid;
    congress_chat_id uuid;
    audit_event_count integer;
    elder_character_id uuid;
    invited_character_id uuid;
    inviter_character_id uuid;
    system_family_updated_at_before timestamptz;
    system_family_updated_at_after timestamptz;
  BEGIN
    INSERT INTO cities (name, slug) VALUES ('Subtype Smoke City', 'subtype-smoke-city') RETURNING id INTO city_id;
    INSERT INTO geo_zones (city_id, zone_kind, name, geometry)
    VALUES (city_id, 'district', 'Subtype Smoke District', ST_GeomFromText('POLYGON((37.6 55.7,37.7 55.7,37.7 55.8,37.6 55.7))', 4326))
    RETURNING id INTO district_zone_id;
    INSERT INTO geo_zones (city_id, zone_kind, name, state, disabled_at, geometry)
    VALUES (city_id, 'district', 'Subtype Smoke Disabled District', 'disabled', now(), ST_GeomFromText('POLYGON((37.8 55.7,37.9 55.7,37.9 55.8,37.8 55.7))', 4326))
    RETURNING id INTO disabled_district_zone_id;
    INSERT INTO geo_zones (city_id, zone_kind, name)
    VALUES (city_id, 'spot', 'Subtype Smoke Spot')
    RETURNING id INTO spot_zone_id;

    INSERT INTO districts (geo_zone_id, district_code) VALUES (district_zone_id, 'SMOKE') RETURNING id INTO smoke_district_id;
    INSERT INTO districts (geo_zone_id, district_code) VALUES (disabled_district_zone_id, 'SMOKEDISABLED') RETURNING id INTO disabled_district_id;

    SELECT count(*) INTO district_chat_count
    FROM district_chats
    WHERE district_chats.district_id = smoke_district_id AND district_chats.geo_zone_id = district_zone_id;
    IF district_chat_count <> 1 THEN
      RAISE EXCEPTION 'district chat was not auto-created';
    END IF;

    BEGIN
      INSERT INTO districts (geo_zone_id, district_code) VALUES (spot_zone_id, 'BADSPOT');
      RAISE EXCEPTION 'district subtype mismatch was not rejected';
    EXCEPTION WHEN foreign_key_violation THEN
      NULL;
    END;

    BEGIN
      INSERT INTO district_chats (district_id, geo_zone_id) VALUES (gen_random_uuid(), spot_zone_id);
      RAISE EXCEPTION 'district chat was tied to a spot';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    BEGIN
      INSERT INTO district_chats (district_id, geo_zone_id) VALUES (disabled_district_id, disabled_district_zone_id);
      RAISE EXCEPTION 'disabled district chat direct insert was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    BEGIN
      INSERT INTO spots (geo_zone_id, spot_kind, short_code, center, radius_meters)
      VALUES (district_zone_id, 'social', 'BAD', ST_SetSRID(ST_MakePoint(37.6, 55.7), 4326)::geography, 10);
      RAISE EXCEPTION 'spot subtype mismatch was not rejected';
    EXCEPTION WHEN foreign_key_violation THEN
      NULL;
    END;

    INSERT INTO audit_events (actor_account_id, actor_character_id, action, reason_code, target_ref, metadata)
    VALUES ('acc-audit-smoke', 'char-audit-smoke', 'admin.chat_search_performed', 'system_debug', 'admin:chat-search', '{"reason_code":"system_debug","result_count":1,"context_count":0}'::jsonb);
    SELECT count(*) INTO audit_event_count
    FROM audit_events
    WHERE actor_account_id = 'acc-audit-smoke' AND action = 'admin.chat_search_performed';
    IF audit_event_count <> 1 THEN
      RAISE EXCEPTION 'audit event was not stored';
    END IF;
    BEGIN
      INSERT INTO audit_events (actor_account_id, action, target_ref, metadata)
      VALUES ('acc-audit-smoke', 'unsafe.audit', 'admin:unsafe', '{"body":"must-not-store"}'::jsonb);
      RAISE EXCEPTION 'unsafe audit metadata was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    INSERT INTO auth_sessions (session_id, account_id, telegram_user_id, created_at, expires_at, absolute_expires_at)
    VALUES ('session-smoke', 'acc-session-smoke', 'tg-session-smoke', now(), now() + interval '24 hours', now() + interval '30 days');
    IF NOT EXISTS (SELECT 1 FROM auth_sessions WHERE session_id = 'session-smoke' AND revoked_at IS NULL) THEN
      RAISE EXCEPTION 'auth session was not stored';
    END IF;
    INSERT INTO telegram_update_dedup (id, highest_processed_update_id)
    VALUES (true, 100)
    ON CONFLICT (id) DO UPDATE SET highest_processed_update_id = EXCLUDED.highest_processed_update_id;
    INSERT INTO telegram_update_dedup (id, highest_processed_update_id)
    VALUES (true, 99)
    ON CONFLICT (id) DO UPDATE
    SET highest_processed_update_id = EXCLUDED.highest_processed_update_id
    WHERE telegram_update_dedup.highest_processed_update_id < EXCLUDED.highest_processed_update_id;
    IF NOT EXISTS (SELECT 1 FROM telegram_update_dedup WHERE highest_processed_update_id = 100) THEN
      RAISE EXCEPTION 'telegram update high-watermark regressed';
    END IF;
    INSERT INTO outbox_events (event_type, aggregate_type, aggregate_id, payload, event_group, owning_slice, topic_key, producer_source)
    VALUES ('character.status_updated', 'character.*', 'character:smoke', '{"character_id":"char-smoke","revision":1}'::jsonb, 'character.*', 'status-selection', 'character:char-smoke:self', 'db-verify');
    IF NOT EXISTS (SELECT 1 FROM outbox_events WHERE topic_key = 'character:char-smoke:self' AND status = 'pending') THEN
      RAISE EXCEPTION 'outbox event metadata was not stored';
    END IF;

    INSERT INTO accounts (telegram_user_id) VALUES ('family-smoke-1') RETURNING id INTO account_1_id;
    INSERT INTO accounts (telegram_user_id) VALUES ('family-smoke-2') RETURNING id INTO account_2_id;
    INSERT INTO accounts (telegram_user_id) VALUES ('family-smoke-3') RETURNING id INTO account_3_id;
    INSERT INTO characters (account_id, nickname, gender, avatar_url, nickname_locked_after, gender_locked_after)
    VALUES (account_1_id, 'Family Smoke Elder', 'male', 'about:blank', now(), now()) RETURNING id INTO elder_character_id;
    INSERT INTO characters (account_id, nickname, gender, avatar_url, nickname_locked_after, gender_locked_after)
    VALUES (account_2_id, 'Family Smoke Invited', 'female', 'about:blank', now(), now()) RETURNING id INTO invited_character_id;
    INSERT INTO characters (account_id, nickname, gender, avatar_url, nickname_locked_after, gender_locked_after)
    VALUES (account_3_id, 'Family Smoke Inviter', 'male', 'about:blank', now(), now()) RETURNING id INTO inviter_character_id;
    IF NOT EXISTS (
      SELECT 1 FROM families
      WHERE id = '00000000-0000-4000-8000-000000000009'
        AND tag = 'STATE'
        AND name = 'Государство'
        AND family_type = 'state'
        AND color = 'state'
        AND state = 'active'
    ) THEN
      RAISE EXCEPTION 'system family seed was not applied';
    END IF;
    SELECT updated_at INTO system_family_updated_at_before
    FROM families
    WHERE id = '00000000-0000-4000-8000-000000000009' AND tag = 'STATE';
    EXECUTE $family_seed$INSERT INTO families (id, name, tag, family_type, color, state)
VALUES ('00000000-0000-4000-8000-000000000009', 'Государство', 'STATE', 'state', 'state', 'active')
ON CONFLICT (tag) DO UPDATE SET
  id = EXCLUDED.id,
  name = EXCLUDED.name,
  family_type = EXCLUDED.family_type,
  color = EXCLUDED.color,
  state = EXCLUDED.state,
  updated_at = now()
WHERE families.id IS DISTINCT FROM EXCLUDED.id
   OR families.name IS DISTINCT FROM EXCLUDED.name
   OR families.family_type IS DISTINCT FROM EXCLUDED.family_type
   OR families.color IS DISTINCT FROM EXCLUDED.color
   OR families.state IS DISTINCT FROM EXCLUDED.state$family_seed$;
    SELECT updated_at INTO system_family_updated_at_after
    FROM families
    WHERE id = '00000000-0000-4000-8000-000000000009' AND tag = 'STATE';
    IF system_family_updated_at_after IS DISTINCT FROM system_family_updated_at_before THEN
      RAISE EXCEPTION 'system family seed replay churned updated_at';
    END IF;
    INSERT INTO families (name, tag) VALUES ('Family Smoke One', 'FSM1') RETURNING id INTO family_1_id;
    INSERT INTO families (name, tag) VALUES ('Family Smoke Two', 'FSM2') RETURNING id INTO family_2_id;
    INSERT INTO family_members (family_id, character_id) VALUES (family_1_id, elder_character_id);
    INSERT INTO family_elders (family_id, character_id) VALUES (family_1_id, elder_character_id);
    INSERT INTO congress_chats (family_id) VALUES (family_1_id) RETURNING id INTO congress_chat_id;
    INSERT INTO congress_chat_messages (congress_chat_id, family_id, author_character_id, body)
    VALUES (congress_chat_id, family_1_id, elder_character_id, 'congress smoke ok');
    INSERT INTO family_members (family_id, character_id) VALUES (family_1_id, invited_character_id);

    UPDATE families SET state = 'archived' WHERE id = family_1_id;
    BEGIN
      INSERT INTO congress_chat_messages (congress_chat_id, family_id, author_character_id, body)
      VALUES (congress_chat_id, family_1_id, elder_character_id, 'inactive family congress smoke');
      RAISE EXCEPTION 'inactive family congress message was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;
    UPDATE families SET state = 'active' WHERE id = family_1_id;

    BEGIN
      INSERT INTO congress_chat_messages (congress_chat_id, family_id, author_character_id, body)
      VALUES (congress_chat_id, family_1_id, invited_character_id, 'non elder congress smoke');
      RAISE EXCEPTION 'non-elder congress message was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    BEGIN
      UPDATE family_members SET state = 'leave_requested', leave_requested_at = now(), leave_after = now() + interval '7 days'
      WHERE family_id = family_1_id AND character_id = elder_character_id;
      RAISE EXCEPTION 'active elder leave request was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    UPDATE family_elders SET state = 'removed', removed_at = now()
    WHERE family_id = family_1_id AND character_id = elder_character_id;
    UPDATE family_members SET state = 'leave_requested', leave_requested_at = now(), leave_after = now() + interval '7 days'
    WHERE family_id = family_1_id AND character_id = elder_character_id;
    IF NOT EXISTS (
      SELECT 1 FROM family_members
      WHERE family_id = family_1_id AND character_id = elder_character_id AND state = 'leave_requested'
    ) THEN
      RAISE EXCEPTION 'removed elder leave request was not persistable';
    END IF;

    BEGIN
      INSERT INTO congress_chat_messages (congress_chat_id, family_id, author_character_id, body)
      VALUES (congress_chat_id, family_1_id, elder_character_id, 'left member congress smoke');
      RAISE EXCEPTION 'left member congress message was not rejected';
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;

    BEGIN
      INSERT INTO family_members (family_id, character_id) VALUES (family_2_id, invited_character_id);
      RAISE EXCEPTION 'duplicate active family membership was not rejected';
    EXCEPTION WHEN unique_violation THEN
      NULL;
    END;

    INSERT INTO family_members (family_id, character_id) VALUES (family_1_id, inviter_character_id);
    INSERT INTO family_invites (family_id, invited_character_id, invited_by_character_id)
    VALUES (family_1_id, invited_character_id, inviter_character_id);
    BEGIN
      INSERT INTO family_invites (family_id, invited_character_id, invited_by_character_id)
      VALUES (family_1_id, invited_character_id, inviter_character_id);
      RAISE EXCEPTION 'duplicate pending family invite was not rejected';
    EXCEPTION WHEN unique_violation THEN
      NULL;
    END;
  END $$;
SELECT PostGIS_Full_Version() AS postgis_full_version;
DROP INDEX IF EXISTS outbox_events_published_retention_idx;
DROP INDEX IF EXISTS outbox_events_topic_pending_idx;
ALTER TABLE outbox_events DROP COLUMN IF EXISTS failure_reason;
ALTER TABLE outbox_events DROP COLUMN IF EXISTS producer_source;
ALTER TABLE outbox_events DROP COLUMN IF EXISTS topic_key;
ALTER TABLE outbox_events DROP COLUMN IF EXISTS owning_slice;
ALTER TABLE outbox_events DROP COLUMN IF EXISTS event_group;
DROP TABLE IF EXISTS telegram_update_dedup;
DROP INDEX IF EXISTS auth_sessions_telegram_user_active_idx;
DROP INDEX IF EXISTS auth_sessions_account_active_idx;
DROP TABLE IF EXISTS auth_sessions;
DROP INDEX IF EXISTS audit_events_reason_created_at_idx;
DROP INDEX IF EXISTS audit_events_action_created_at_idx;
DROP INDEX IF EXISTS audit_events_actor_created_at_idx;
DROP TABLE IF EXISTS audit_events;
DROP INDEX IF EXISTS moderation_case_grants_actor_created_idx;
DROP INDEX IF EXISTS moderation_case_grants_report_expiry_idx;
DROP TRIGGER IF EXISTS moderation_case_grants_validate_report_scope_before_write ON moderation_case_grants;
DROP FUNCTION IF EXISTS moderation_case_grants_validate_report_scope();
DROP TABLE IF EXISTS moderation_case_grants;
DROP INDEX IF EXISTS character_blocks_blocked_active_idx;
DROP TABLE IF EXISTS character_blocks;
DROP INDEX IF EXISTS reports_target_created_idx;
DROP INDEX IF EXISTS reports_reporter_created_idx;
DROP INDEX IF EXISTS reports_status_created_idx;
DROP TABLE IF EXISTS reports;
DROP TRIGGER IF EXISTS congress_chat_messages_require_active_elder_before_write ON congress_chat_messages;
DROP FUNCTION IF EXISTS congress_chat_messages_require_active_elder();
DROP TRIGGER IF EXISTS congress_chats_require_active_family_before_write ON congress_chats;
DROP FUNCTION IF EXISTS congress_chats_require_active_family();
DROP INDEX IF EXISTS congress_chat_messages_family_created_idx;
DROP INDEX IF EXISTS congress_chat_messages_chat_created_idx;
DROP TABLE IF EXISTS congress_chat_messages;
DROP TABLE IF EXISTS congress_chats;
DROP TRIGGER IF EXISTS family_vote_ballots_match_vote_family_before_write ON family_vote_ballots;
DROP FUNCTION IF EXISTS family_vote_ballots_match_vote_family();
DROP TRIGGER IF EXISTS family_votes_restore_target_is_removed_elder_before_write ON family_votes;
DROP FUNCTION IF EXISTS family_votes_restore_target_is_removed_elder();
DROP INDEX IF EXISTS family_vote_ballots_vote_idx;
DROP INDEX IF EXISTS family_votes_family_created_idx;
DROP INDEX IF EXISTS family_votes_family_state_idx;
DROP TABLE IF EXISTS family_vote_ballots;
DROP TABLE IF EXISTS family_votes;
DROP TRIGGER IF EXISTS family_members_preserve_elder_membership_before_change ON family_members;
DROP FUNCTION IF EXISTS family_members_preserve_elder_membership();
DROP TRIGGER IF EXISTS family_elders_require_active_member_before_write ON family_elders;
DROP FUNCTION IF EXISTS family_elders_require_active_member();
DROP INDEX IF EXISTS family_invites_one_pending_per_family_character_uidx;
DROP INDEX IF EXISTS family_invites_invited_state_idx;
DROP INDEX IF EXISTS family_invites_family_state_idx;
DROP INDEX IF EXISTS family_elders_family_state_idx;
DROP INDEX IF EXISTS family_members_family_state_idx;
DROP INDEX IF EXISTS family_members_one_current_per_character_uidx;
DROP INDEX IF EXISTS family_members_character_state_idx;
DROP TABLE IF EXISTS family_invites;
ALTER TABLE family_members DROP COLUMN IF EXISTS leave_cancelled_at;
DROP TABLE IF EXISTS family_elders;
DROP TABLE IF EXISTS family_members;
DROP TABLE IF EXISTS families;
DROP INDEX IF EXISTS mini_game_sessions_definition_state_idx;
DROP INDEX IF EXISTS mini_game_participants_character_idx;
DROP INDEX IF EXISTS mini_game_rooms_spot_idx;
DROP INDEX IF EXISTS mini_game_rooms_host_character_idx;
DROP INDEX IF EXISTS mini_game_rooms_definition_state_idx;
DROP INDEX IF EXISTS mini_game_definitions_active_idx;
DROP TABLE IF EXISTS mini_game_sessions;
DROP TABLE IF EXISTS mini_game_participants;
DROP TABLE IF EXISTS mini_game_rooms;
DROP TABLE IF EXISTS mini_game_definitions;
DROP INDEX IF EXISTS district_chats_created_at_idx;
DROP INDEX IF EXISTS district_chats_geo_zone_idx;
DROP TRIGGER IF EXISTS geo_zones_ensure_active_district_chats_after_write ON geo_zones;
DROP FUNCTION IF EXISTS ensure_active_district_chats_for_geo_zone();
DROP TRIGGER IF EXISTS districts_ensure_active_chat_after_write ON districts;
DROP FUNCTION IF EXISTS ensure_active_district_chat();
DROP TRIGGER IF EXISTS district_chats_reject_inactive_district_before_write ON district_chats;
DROP FUNCTION IF EXISTS reject_inactive_district_chat();
DROP TABLE IF EXISTS district_chats;
ALTER TABLE districts DROP CONSTRAINT IF EXISTS districts_id_geo_zone_id_unique;
DROP INDEX IF EXISTS spots_center_gix;
DROP INDEX IF EXISTS spots_kind_short_code_idx;
DROP INDEX IF EXISTS geo_zones_geometry_gix;
DROP INDEX IF EXISTS geo_zones_city_kind_state_idx;
DROP TABLE IF EXISTS spots;
DROP TABLE IF EXISTS districts;
DROP TABLE IF EXISTS geo_zones;
DROP TABLE IF EXISTS cities;
DROP INDEX IF EXISTS status_presets_topic_active_sort_idx;
DROP INDEX IF EXISTS status_topics_active_sort_idx;
DROP TABLE IF EXISTS status_presets;
DROP TABLE IF EXISTS status_topics;
DROP TABLE IF EXISTS character_skill_states;
DROP INDEX IF EXISTS characters_onboarding_completed_idx;
DROP TABLE IF EXISTS characters;
DROP TABLE IF EXISTS accounts;
DROP INDEX IF EXISTS outbox_events_status_created_at_idx;
DROP TABLE IF EXISTS outbox_events;
DROP INDEX IF EXISTS operation_log_created_at_idx;
DROP TABLE IF EXISTS operation_log;
DROP TABLE IF EXISTS schema_migrations;
