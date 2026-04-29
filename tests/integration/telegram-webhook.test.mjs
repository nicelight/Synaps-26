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
  const result = backend.handleTelegramWebhookRequest({
    headers: { "x-telegram-bot-api-secret-token": "expected-secret" },
    body: { update_id: 42, message: { text: "ignored by foundation" } },
    config,
    traceId: "trace-ok"
  });

  assert.deepEqual(result, {
    status: 200,
    body: {
      ok: true,
      accepted_update_id: 42
    }
  });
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

test("telegram webhook accepts update object without dispatch side effects", () => {
  const config = backend.parseTelegramWebhookConfig({ TELEGRAM_WEBHOOK_SECRET: "expected-secret" });
  const result = backend.handleTelegramWebhookRequest({
    headers: { "X-Telegram-Bot-Api-Secret-Token": "expected-secret" },
    body: { callback_query: { id: "ignored" } },
    config
  });

  assert.deepEqual(result, {
    status: 200,
    body: {
      ok: true,
      accepted_update_id: null
    }
  });
});
