import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const draft = {
  auditType: "admin.chat_search_performed",
  actorAccountId: "acc-admin",
  actorCharacterId: "char-admin",
  targetRef: "admin:chat-search",
  payload: {
    reason_code: "system_debug",
    chat_types: ["glade"],
    result_count: 1,
    context_count: 0,
    trace_id: "trace-audit-store"
  },
  occurredAt: "2026-04-29T12:00:00.000Z"
};

test("in-memory audit store normalizes draft into durable-safe record shape", async () => {
  const store = backend.createInMemoryAuditEventStore();

  const records = await backend.commitAuditDrafts({ drafts: [draft], auditStore: store });

  assert.equal(records.length, 1);
  assert.equal(records[0].actorAccountId, "acc-admin");
  assert.equal(records[0].actorCharacterId, "char-admin");
  assert.equal(records[0].action, "admin.chat_search_performed");
  assert.equal(records[0].reasonCode, "system_debug");
  assert.equal(records[0].targetRef, "admin:chat-search");
  assert.equal(records[0].metadata.reason_code, "system_debug");
  assert.equal(records[0].metadata.q, undefined);
  assert.equal(records[0].metadata.body, undefined);
  assert.equal(store.list()[0].id, records[0].id);
});

test("audit store rejects unsafe metadata before persistence", async () => {
  const store = backend.createInMemoryAuditEventStore();

  await assert.rejects(
    () => backend.commitAuditDrafts({ drafts: [{ ...draft, payload: { ...draft.payload, body: "raw message" } }], auditStore: store }),
    { code: "AUDIT_METADATA_FORBIDDEN_FIELD" }
  );
  assert.equal(store.list().length, 0);
});

test("postgres audit store writes expected audit_events insert shape", async () => {
  const queries = [];
  const store = backend.createPostgresAuditEventStore({
    async query(sql, params) {
      queries.push({ sql, params });
    }
  });

  const record = await store.append(draft, { id: "00000000-0000-4000-8000-000000000011" });

  assert.equal(queries.length, 1);
  assert.match(queries[0].sql, /INSERT INTO audit_events/);
  assert.deepEqual(queries[0].params.slice(1, 7), [
    "acc-admin",
    "char-admin",
    "admin.chat_search_performed",
    "system_debug",
    "admin:chat-search",
    JSON.stringify(draft.payload)
  ]);
  assert.equal(record.id, "00000000-0000-4000-8000-000000000011");
});
