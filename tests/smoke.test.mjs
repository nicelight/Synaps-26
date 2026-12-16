import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const root = process.cwd();

test("workspace scripts are present", async () => {
  const packageJson = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
  assert.equal(packageJson.scripts.lint, "node tests/lint.mjs");
  assert.equal(packageJson.scripts.typecheck, "tsc -p tsconfig.json --noEmit");
  assert.equal(packageJson.scripts["test:harness"], "node tests/harness/self-test.mjs");
  assert.equal(packageJson.scripts["test:unit"], "node tests/harness/run-layer.mjs unit");
  assert.equal(packageJson.scripts["test:integration"], "node tests/harness/run-layer.mjs integration");
  assert.equal(packageJson.scripts["test:security"], "node --test tests/security/*.test.mjs");
  assert.equal(packageJson.scripts["test:admin"], "node --test tests/admin/*.test.mjs");
  assert.equal(packageJson.scripts["test:e2e"], "node tests/harness/run-layer.mjs e2e");
  assert.equal(packageJson.scripts.test, "npm run build && npm run test:harness && node --test tests/smoke.test.mjs tests/db/*.test.mjs tests/realtime/*.test.mjs && npm run test:unit && npm run test:integration && npm run test:security && npm run test:admin && npm run test:e2e");
  assert.equal(packageJson.scripts["db:verify"], "npm run build && node tests/db/verify-db.mjs");
});

test("compiled source roots are importable", async () => {
  const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
  const frontend = await import(pathToFileURL(path.join(root, "dist/frontend/src/index.js")).href);
  const admin = await import(pathToFileURL(path.join(root, "dist/frontend-admin/src/index.js")).href);

  assert.equal(backend.backendSkeleton.architecture, "modular-layered-monolith");
  assert.equal(backend.mvpSlices.length, 15);
  assert.equal(backend.platformCapabilities.includes("realtime-sse"), true);
  assert.equal(frontend.describeMiniAppShell(), "telegram-mini-app:map");
  assert.equal(admin.describeAdminAppShell(), "web-admin:operations-and-geo-admin");
});

test("backend HTTP bootstrap serves health and routed handler", async () => {
  const { createBackendHttpServer } = await import(pathToFileURL(path.join(root, "dist/backend/src/platform/http/server.js")).href);
  const server = createBackendHttpServer({ env: {} });
  await new Promise((resolve) => server.listen(0, resolve));

  try {
    const address = server.address();
    assert.equal(typeof address, "object");
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);
    assert.equal((await health.json()).ok, true);

    const statusTopics = await fetch(`${baseUrl}/api/v1/status-topics`);
    assert.equal(statusTopics.status, 200);
    const body = await statusTopics.json();
    assert.equal(Array.isArray(body.topics), true);
    assert.equal(body.topics.length > 0, true);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test("backend HTTP bootstrap guards cookie-auth mutations by origin", async () => {
  const { createBackendHttpServer } = await import(pathToFileURL(path.join(root, "dist/backend/src/platform/http/server.js")).href);
  const { createInMemoryAuthSessionStore } = await import(pathToFileURL(path.join(root, "dist/backend/src/platform/auth/index.js")).href);
  const sessions = createInMemoryAuthSessionStore();
  sessions.create({ accountId: "acc-csrf", telegramUserId: "csrf-user" }, { now: new Date("2026-04-29T08:00:00.000Z"), sessionId: "session-csrf" });
  const server = createBackendHttpServer({ env: { CSRF_ALLOWED_ORIGINS: "https://app.example" }, sessions });
  await new Promise((resolve) => server.listen(0, resolve));

  try {
    const address = server.address();
    assert.equal(typeof address, "object");
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const cookie = "synaps_session=session-csrf";

    const missingOrigin = await fetch(`${baseUrl}/api/v1/auth/logout`, { method: "POST", headers: { cookie } });
    assert.equal(missingOrigin.status, 403);
    assert.equal((await missingOrigin.json()).error.code, "CSRF_ORIGIN_FORBIDDEN");

    const evilOrigin = await fetch(`${baseUrl}/api/v1/auth/logout`, { method: "POST", headers: { cookie, origin: "https://evil.example" } });
    assert.equal(evilOrigin.status, 403);
    assert.equal((await evilOrigin.json()).error.code, "CSRF_ORIGIN_FORBIDDEN");

    const publicGet = await fetch(`${baseUrl}/api/v1/status-topics`, { headers: { origin: "https://evil.example" } });
    assert.equal(publicGet.status, 200);

    const allowedOrigin = await fetch(`${baseUrl}/api/v1/auth/logout`, { method: "POST", headers: { cookie, origin: "https://app.example" } });
    assert.equal(allowedOrigin.status, 204);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test("architecture baseline directories exist", async () => {
  const directories = [
    "backend/src/slices",
    "backend/src/platform",
    "backend/src/db",
    "frontend/src",
    "frontend-admin/src"
  ];

  for (const directory of directories) {
    assert.equal((await stat(path.join(root, directory))).isDirectory(), true, directory);
  }
});
