import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const frontend = await import(pathToFileURL(path.join(root, "dist/frontend/src/index.js")).href);
const frontendAdmin = await import(pathToFileURL(path.join(root, "dist/frontend-admin/src/index.js")).href);

test("frontend exports browser shell mount and replaces root content", () => {
  assert.equal(typeof frontend.mountMiniAppBrowserShell, "function");
  const rootElement = { innerHTML: "<p>stale</p>" };

  const first = frontend.mountMiniAppBrowserShell(rootElement, { viewportWidth: 390, viewportHeight: 740 });
  const firstHtml = rootElement.innerHTML;
  const second = frontend.mountMiniAppBrowserShell(rootElement, { viewportWidth: 390, viewportHeight: 740 });

  assert.equal(first.state.screen, "map");
  assert.equal(second.state.screen, "map");
  assert.match(rootElement.innerHTML, /data-screen="map"/);
  assert.match(rootElement.innerHTML, /<style>/);
  assert.equal(rootElement.innerHTML.includes("stale"), false);
  assert.equal(rootElement.innerHTML, firstHtml);
});

test("frontend-admin exports browser shell mount and replaces root content", () => {
  assert.equal(typeof frontendAdmin.mountAdminBrowserShell, "function");
  const rootElement = { innerHTML: "<p>stale</p>" };

  const first = frontendAdmin.mountAdminBrowserShell(rootElement);
  const firstHtml = rootElement.innerHTML;
  const second = frontendAdmin.mountAdminBrowserShell(rootElement);

  assert.deepEqual(first.groupedRows, second.groupedRows);
  assert.match(rootElement.innerHTML, /data-shell="web-admin"/);
  assert.match(rootElement.innerHTML, /Grouped geo locations/);
  assert.equal(rootElement.innerHTML.includes("stale"), false);
  assert.equal(rootElement.innerHTML, firstHtml);
});
