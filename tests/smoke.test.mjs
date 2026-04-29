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
