import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);
const endpointMap = fs.readFileSync(path.join(root, "doc/EndpointMap.md"), "utf8");

test("exported backend route metadata is mentioned in EndpointMap", () => {
  const routes = collectExportedRouteMetadata(backend);
  assert.ok(routes.length > 0, "expected exported route metadata");

  const missing = routes.filter((route) => !endpointMapMentionsRoute(endpointMap, route));
  assert.deepEqual(missing, []);
});

function collectExportedRouteMetadata(namespace) {
  const routes = [];
  const seen = new Set();

  for (const value of Object.values(namespace)) {
    collectRoutes(value, routes, seen);
  }

  return routes.sort((a, b) => `${a.method} ${a.path}`.localeCompare(`${b.method} ${b.path}`));
}

function collectRoutes(value, routes, seen) {
  if (!value || typeof value !== "object" || seen.has(value)) {
    return;
  }
  seen.add(value);

  if (isRouteMetadata(value)) {
    routes.push({ method: value.method, path: value.path });
    return;
  }

  for (const child of Object.values(value)) {
    collectRoutes(child, routes, seen);
  }
}

function isRouteMetadata(value) {
  return typeof value.method === "string" && typeof value.path === "string" && value.path.startsWith("/api/v1/");
}

function endpointMapMentionsRoute(documentText, route) {
  const pathWithoutPrefix = route.path.slice("/api/v1".length);
  return documentText.includes(`| ${route.method} | \`${pathWithoutPrefix}`) || documentText.includes(`| ${route.method} | \`${pathWithoutPrefix}?`);
}
