import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const frontend = await import(pathToFileURL(path.join(root, "dist/frontend/src/index.js")).href);

const marker = {
  marker_id: "marker-1",
  character_id: "character-1",
  display_location: { lat: 55.751, lon: 37.617 },
  display_precision_meters: 50,
  beam: { inner_point_color: "female" },
  status_preview: { text: "ищу компанию" },
  verified_location: { lat: 55.751234, lon: 37.617456 }
};

test("Mini App shell opens on a map-first screen", () => {
  assert.equal(frontend.describeMiniAppShell(), "telegram-mini-app:map");

  const state = frontend.createMapScreenState({
    characters: [marker],
    viewportWidth: 390,
    viewportHeight: 740
  });

  assert.equal(state.screen, "map");
  assert.equal(state.mode, "map-ready");
  assert.equal(state.viewport.mobile, true);
  assert.equal(state.visibleCount, 1);
});

test("map UI renders beam markers and status previews, not avatars", () => {
  const state = frontend.createMapScreenState({
    characters: [marker],
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = frontend.renderMapScreenHtml(state);

  assert.match(html, /synaps-beam--female/);
  assert.match(html, /ищу компанию/);
  assert.equal(html.includes("avatar"), false);
  assert.equal(html.includes("verified_location"), false);
  assert.equal(JSON.stringify(state).includes("verified_location"), false);
});

test("map UI renders backend markers as-is and flags overflow diagnostics", () => {
  const state = frontend.createMapScreenState({
    characters: Array.from({ length: 35 }, (_, index) => ({
      ...marker,
      marker_id: `marker-${index}`,
      character_id: `character-${index}`
    })),
    viewportWidth: 360,
    viewportHeight: 640
  });
  const html = frontend.renderMapScreenHtml(state);

  assert.equal(state.visibleCount, 35);
  assert.equal(state.markers.length, 35);
  assert.equal(state.markers.at(30).markerId, "marker-30");
  assert.deepEqual(state.diagnostics, ["map-characters-contract-overflow:35"]);
  assert.match(html, /data-marker-id="marker-34"/);
  assert.match(html, /data-testid="map-contract-diagnostic"/);
  assert.equal(state.viewport.mobile, true);
  assert.equal(state.viewport.height, 640);
});

test("map UI degrades to map-unavailable state through provider/config contract", () => {
  const invalidProvider = frontend.createProjectMapProviderConfig({ styleUrl: "https://tiles.example/style.json" });
  assert.deepEqual(invalidProvider, { state: "unavailable", reason: "style-url-invalid" });

  const state = frontend.createMapScreenState({
    characters: [marker],
    provider: { styleUrl: "https://tiles.example/style.json" },
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = frontend.renderMapScreenHtml(state);

  assert.equal(state.mode, "map-unavailable");
  assert.equal(state.providerStyleUrl, null);
  assert.match(html, /data-testid="map-unavailable"/);
  assert.match(html, /Nearby previews stay privacy-safe/);
});

test("MapLibre adapter reports unavailable without runtime dependency or WebGL weakening rules", () => {
  const result = frontend.createMapLibreRenderer({
    container: null,
    config: null,
    maplibre: null,
    center: [37.617, 55.751],
    zoom: 14
  });

  assert.deepEqual(result, { state: "unavailable", reason: "container-missing" });
});
