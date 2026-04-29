import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const botToken = "123456:test-token";
const now = new Date("2026-04-29T06:00:00.000Z");

test("Telegram initData adapter validates signed auth payload", async () => {
  const initData = signedInitData({ user: { id: 42, username: "street_wanderer", first_name: "Street" } });

  const result = await backend.validateTelegramInitData({ initData, botToken, now });

  assert.equal(result.telegramUserId, "42");
  assert.equal(result.username, "street_wanderer");
  assert.equal(result.authDate.toISOString(), "2026-04-29T06:00:00.000Z");
});

test("Telegram auth route issues HTTP-only secure SameSite=None cookie without token body", async () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  const initData = signedInitData({ user: { id: 77, username: "nearby_user" } });

  const result = await backend.handleTelegramAuthRequest({
    body: { init_data: initData },
    dependencies: {
      botToken,
      sessions,
      now,
      sessionId: "session-test-77",
      resolveAccount: (telegram) => ({ accountId: `acc-${telegram.telegramUserId}`, characterId: "char-77" })
    },
    traceId: "trace-auth-ok"
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.account_id, "acc-77");
  assert.equal(result.body.character_id, "char-77");
  assert.equal(result.body.session, "cookie");
  assert.equal("access_token" in result.body, false);
  assert.match(result.headers["set-cookie"], /^synaps_session=session-test-77;/);
  assert.match(result.headers["set-cookie"], /HttpOnly/);
  assert.match(result.headers["set-cookie"], /Secure/);
  assert.match(result.headers["set-cookie"], /SameSite=None/);

  const extracted = backend.extractAuthSessionFromRequest({
    headers: { cookie: result.headers["set-cookie"] },
    sessions,
    now
  });
  assert.equal(extracted?.accountId, "acc-77");
  assert.equal(extracted?.telegramUserId, "77");
});

test("Telegram auth failures return public-safe envelope without initData leak", async () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  const rawInitData = signedInitData({ user: { id: 88, username: "leaky" } }).replace(/hash=[a-f0-9]+/, "hash=bad");

  const result = await backend.handleTelegramAuthRequest({
    body: { initData: rawInitData },
    dependencies: {
      botToken,
      sessions,
      now,
      resolveAccount: () => ({ accountId: "acc-never", characterId: null })
    },
    traceId: "trace-auth-fail"
  });

  assert.equal(result.status, 401);
  assert.deepEqual(result.body, {
    error: {
      code: "TELEGRAM_AUTH_INVALID",
      message: "Telegram authentication failed.",
      details: {}
    },
    trace_id: "trace-auth-fail"
  });
  assert.equal(JSON.stringify(result.body).includes("leaky"), false);
  assert.equal(JSON.stringify(result.body).includes("hash="), false);
});

test("logout clears cookie and revokes extracted session", async () => {
  const sessions = backend.createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-logout", telegramUserId: "99" }, { now, sessionId: "session-logout" });

  const result = backend.handleLogoutRequest({
    headers: { cookie: "synaps_session=session-logout" },
    sessions,
    now
  });

  assert.equal(result.status, 204);
  assert.match(result.headers["set-cookie"], /^synaps_session=; Max-Age=0;/);
  assert.equal(backend.verifyAuthSession(sessions, "session-logout", now), null);
});

test("onboarding creation accepts snake_case operation_id for API compatibility", () => {
  const store = backend.createInMemoryAccountCharacterIdempotencyStore();
  const result = backend.createAccountCharacterOnboarding({
    operation_id: "op-snake-case",
    accountId: "acc-snake",
    characterId: "char-snake",
    telegramUserId: "tg-snake",
    telegramUsername: "snake_wanderer",
    nickname: "Snake Wanderer",
    gender: "male",
    geoConsentGranted: true,
    startingStatusRef: "preset:meet",
    now
  }, store);

  assert.equal(result.operationLog.operationId, "op-snake-case");
});

function signedInitData({ user, authDate = Math.floor(now.getTime() / 1000) }) {
  const params = new URLSearchParams({
    auth_date: String(authDate),
    query_id: "query-test",
    user: JSON.stringify(user)
  });
  const dataCheckString = [...params.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = createHmac("sha256", "WebAppData").update(botToken).digest();
  const hash = createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  params.set("hash", hash);
  return params.toString();
}
