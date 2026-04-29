import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("telegram webhook route contract matches endpoint map", () => {
  assert.deepEqual(backend.telegramWebhookRoute, {
    method: "POST",
    path: "/api/v1/telegram/webhook",
    auth: "telegram-secret",
    operationId: false
  });
});

test("telegram webhook accepts valid secret and safely acknowledges update", () => {
  const config = backend.parseTelegramWebhookConfig({ TELEGRAM_WEBHOOK_SECRET: "expected-secret" });
  const deduplicator = backend.createInMemoryTelegramUpdateDeduplicator();
  const dispatchedUpdates = [];
  const result = backend.handleTelegramWebhookRequest({
    headers: { "x-telegram-bot-api-secret-token": "expected-secret" },
    body: { update_id: 42, message: { text: "ignored by foundation" } },
    config,
    traceId: "trace-ok",
    deduplicator,
    dispatcher: (update) => dispatchedUpdates.push(update)
  });

  assert.deepEqual(result, {
    status: 200,
    body: {
      ok: true,
      accepted_update_id: 42
    }
  });
  assert.equal(dispatchedUpdates.length, 1);
  assert.equal(dispatchedUpdates[0].update_id, 42);
});

test("telegram webhook rejects invalid secret with generic envelope", () => {
  const config = backend.parseTelegramWebhookConfig({ TELEGRAM_WEBHOOK_SECRET: "expected-secret" });
  const result = backend.handleTelegramWebhookRequest({
    headers: { "x-telegram-bot-api-secret-token": "wrong-secret" },
    body: { update_id: 42 },
    config,
    traceId: "trace-auth"
  });

  assert.equal(result.status, 401);
  assert.deepEqual(result.body, {
    error: {
      code: "TELEGRAM_WEBHOOK_UNAUTHORIZED",
      message: "Unauthorized",
      details: {}
    },
    trace_id: "trace-auth"
  });
  assert.equal(JSON.stringify(result).includes("expected-secret"), false);
  assert.equal(JSON.stringify(result).includes("wrong-secret"), false);
});

test("telegram webhook rejects missing runtime secret without leaking payload", () => {
  const result = backend.handleTelegramWebhookRequest({
    headers: { "x-telegram-bot-api-secret-token": "provided-secret" },
    body: { update_id: 7, token: "raw-sensitive-value" },
    config: backend.parseTelegramWebhookConfig({}),
    traceId: "trace-missing-config"
  });

  assert.equal(result.status, 401);
  assert.equal(result.body.error.code, "TELEGRAM_WEBHOOK_UNAUTHORIZED");
  assert.equal(JSON.stringify(result).includes("provided-secret"), false);
  assert.equal(JSON.stringify(result).includes("raw-sensitive-value"), false);
});

test("telegram webhook returns public-safe parse error envelope", () => {
  const config = backend.parseTelegramWebhookConfig({ TELEGRAM_WEBHOOK_SECRET: "expected-secret" });
  const result = backend.handleTelegramWebhookRequest({
    headers: { "x-telegram-bot-api-secret-token": "expected-secret" },
    body: { update_id: -1, rawInitData: "must-not-leak" },
    config,
    traceId: "trace-parse"
  });

  assert.equal(result.status, 400);
  assert.deepEqual(result.body, {
    error: {
      code: "TELEGRAM_WEBHOOK_INVALID",
      message: "Invalid webhook payload",
      details: {}
    },
    trace_id: "trace-parse"
  });
  assert.equal(JSON.stringify(result).includes("must-not-leak"), false);
});

test("telegram webhook rejects missing update_id with public-safe envelope", () => {
  const config = backend.parseTelegramWebhookConfig({ TELEGRAM_WEBHOOK_SECRET: "expected-secret" });
  const result = backend.handleTelegramWebhookRequest({
    headers: { "X-Telegram-Bot-Api-Secret-Token": "expected-secret" },
    body: { callback_query: { id: "must-not-leak" } },
    config,
    traceId: "trace-missing-update"
  });

  assert.equal(result.status, 400);
  assert.deepEqual(result.body, {
    error: {
      code: "TELEGRAM_WEBHOOK_INVALID",
      message: "Invalid webhook payload",
      details: {}
    },
    trace_id: "trace-missing-update"
  });
  assert.equal(JSON.stringify(result).includes("must-not-leak"), false);
});

test("telegram webhook rejects nonnumeric update_id with public-safe envelope", () => {
  const config = backend.parseTelegramWebhookConfig({ TELEGRAM_WEBHOOK_SECRET: "expected-secret" });
  const result = backend.handleTelegramWebhookRequest({
    headers: { "x-telegram-bot-api-secret-token": "expected-secret" },
    body: { update_id: "42", token: "must-not-leak" },
    config,
    traceId: "trace-nonnumeric-update"
  });

  assert.equal(result.status, 400);
  assert.equal(result.body.error.code, "TELEGRAM_WEBHOOK_INVALID");
  assert.equal(result.body.error.message, "Invalid webhook payload");
  assert.deepEqual(result.body.error.details, {});
  assert.equal(result.body.trace_id, "trace-nonnumeric-update");
  assert.equal(JSON.stringify(result).includes("must-not-leak"), false);
});

test("telegram webhook rejects non-plain or inherited update_id payloads", () => {
  const config = backend.parseTelegramWebhookConfig({ TELEGRAM_WEBHOOK_SECRET: "expected-secret" });
  const inheritedUpdateId = Object.create({ update_id: 321, token: "must-not-leak" });
  const customPrototypePayload = Object.assign(Object.create({ marker: true }), { update_id: 322, token: "must-not-leak" });
  const arrayPayload = Object.assign([], { update_id: 323, token: "must-not-leak" });
  const cases = [inheritedUpdateId, customPrototypePayload, arrayPayload, null, new Date()];
  const dispatchedUpdates = [];

  for (const body of cases) {
    const result = backend.handleTelegramWebhookRequest({
      headers: { "x-telegram-bot-api-secret-token": "expected-secret" },
      body,
      config,
      traceId: "trace-object-shape",
      dispatcher: (update) => dispatchedUpdates.push(update)
    });

    assert.equal(result.status, 400);
    assert.equal(result.body.error.code, "TELEGRAM_WEBHOOK_INVALID");
    assert.equal(result.body.error.message, "Invalid webhook payload");
    assert.deepEqual(result.body.error.details, {});
    assert.equal(result.body.trace_id, "trace-object-shape");
    assert.equal(JSON.stringify(result).includes("must-not-leak"), false);
  }

  assert.deepEqual(dispatchedUpdates, []);
});

test("telegram webhook idempotently acknowledges duplicate update without duplicate dispatch", () => {
  const config = backend.parseTelegramWebhookConfig({ TELEGRAM_WEBHOOK_SECRET: "expected-secret" });
  const deduplicator = backend.createInMemoryTelegramUpdateDeduplicator();
  const dispatchedUpdateIds = [];
  const request = {
    headers: { "x-telegram-bot-api-secret-token": "expected-secret" },
    body: { update_id: 100, message: { text: "ignored by foundation" } },
    config,
    deduplicator,
    dispatcher: (update) => dispatchedUpdateIds.push(update.update_id)
  };

  const first = backend.handleTelegramWebhookRequest(request);
  const duplicate = backend.handleTelegramWebhookRequest(request);

  assert.equal(first.status, 200);
  assert.equal(duplicate.status, 200);
  assert.deepEqual(first.body, { ok: true, accepted_update_id: 100 });
  assert.deepEqual(duplicate.body, { ok: true, accepted_update_id: 100 });
  assert.deepEqual(dispatchedUpdateIds, [100]);
});

test("telegram webhook idempotently acknowledges old update without dispatch", () => {
  const config = backend.parseTelegramWebhookConfig({ TELEGRAM_WEBHOOK_SECRET: "expected-secret" });
  const deduplicator = backend.createInMemoryTelegramUpdateDeduplicator();
  const dispatchedUpdateIds = [];

  const first = backend.handleTelegramWebhookRequest({
    headers: { "x-telegram-bot-api-secret-token": "expected-secret" },
    body: { update_id: 200 },
    config,
    deduplicator,
    dispatcher: (update) => dispatchedUpdateIds.push(update.update_id)
  });
  const old = backend.handleTelegramWebhookRequest({
    headers: { "x-telegram-bot-api-secret-token": "expected-secret" },
    body: { update_id: 199 },
    config,
    deduplicator,
    dispatcher: (update) => dispatchedUpdateIds.push(update.update_id)
  });

  assert.equal(first.status, 200);
  assert.equal(old.status, 200);
  assert.deepEqual(old.body, { ok: true, accepted_update_id: 199 });
  assert.deepEqual(dispatchedUpdateIds, [200]);
});
