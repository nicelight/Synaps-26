import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("Postgres auth session store persists and reads session rows through executor boundary", async () => {
  const calls = [];
  const store = backend.createPostgresAuthSessionStore({
    async query(sql, params) {
      calls.push({ sql, params });
      if (sql.includes("SELECT session_id")) {
        return [{
          session_id: "session-db",
          account_id: "acc-db",
          telegram_user_id: "tg-db",
          created_at: "2026-04-29T06:00:00.000Z",
          expires_at: "2026-04-30T06:00:00.000Z",
          absolute_expires_at: "2026-05-29T06:00:00.000Z",
          revoked_at: null
        }];
      }
      return [];
    }
  });

  const created = await store.create(
    { accountId: "acc-db", telegramUserId: "tg-db" },
    { now: new Date("2026-04-29T06:00:00.000Z"), sessionId: "session-db" }
  );
  const loaded = await store.get("session-db");
  await store.revoke("session-db", new Date("2026-04-29T07:00:00.000Z"));

  assert.equal(created.sessionId, "session-db");
  assert.equal(loaded?.accountId, "acc-db");
  assert.match(calls[0].sql, /INSERT INTO auth_sessions/);
  assert.deepEqual(calls[0].params.slice(0, 3), ["session-db", "acc-db", "tg-db"]);
  assert.match(calls[1].sql, /FROM auth_sessions/);
  assert.match(calls[2].sql, /UPDATE auth_sessions/);
});

test("Postgres Telegram update deduplicator advances only on inserted or raised high-watermark", async () => {
  const calls = [];
  const deduplicator = backend.createPostgresTelegramUpdateDeduplicator({
    async query(sql, params) {
      calls.push({ sql, params });
      return params[0] === 42 ? [{ highest_processed_update_id: 42 }] : [];
    }
  });

  assert.equal(await deduplicator.markDispatchable(42), true);
  assert.equal(await deduplicator.markDispatchable(41), false);
  assert.match(calls[0].sql, /INSERT INTO telegram_update_dedup/);
  assert.match(calls[0].sql, /WHERE telegram_update_dedup\.highest_processed_update_id < EXCLUDED\.highest_processed_update_id/);
});

test("Postgres outbox event store persists event metadata and maps returned rows", async () => {
  const calls = [];
  const store = backend.createPostgresOutboxEventStore({
    async query(sql, params) {
      calls.push({ sql, params });
      if (sql.includes("RETURNING id")) {
        return [{
          id: "00000000-0000-4000-8000-000000000001",
          event_type: "character.status_updated",
          event_group: "character.*",
          owning_slice: "status-selection",
          topic_key: "character:char-1:self",
          producer_source: "test",
          payload: { character_id: "char-1", revision: 1 },
          status: "published",
          created_at: "2026-04-29T06:00:00.000Z",
          published_at: "2026-04-29T06:01:00.000Z",
          failure_reason: null
        }];
      }
      return [];
    }
  });
  const draft = {
    eventType: "character.status_updated",
    owningSlice: "status-selection",
    eventGroup: "character.*",
    topicKey: "character:char-1:self",
    payload: { character_id: "char-1", revision: 1 },
    producerSource: "test"
  };

  const created = await store.append(draft, {
    id: "00000000-0000-4000-8000-000000000001",
    createdAt: new Date("2026-04-29T06:00:00.000Z")
  });
  const published = await store.markPublished("00000000-0000-4000-8000-000000000001", new Date("2026-04-29T06:01:00.000Z"));

  assert.equal(created.draft.topicKey, "character:char-1:self");
  assert.equal(published.status, "published");
  assert.match(calls[0].sql, /INSERT INTO outbox_events/);
  assert.match(calls[0].sql, /event_group, owning_slice, topic_key, producer_source, failure_reason/);
  assert.equal(calls[0].params[9], "status-selection");
  assert.match(calls[1].sql, /SET status = 'published'/);
});
