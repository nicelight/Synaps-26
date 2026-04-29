import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const frontend = await import(pathToFileURL(path.join(root, "dist/frontend/src/index.js")).href);

const spots = [
  {
    spot_id: "social-yard",
    kind: "social",
    name: "Social Yard",
    description: "Meet people without leaving the district.",
    center: { lat: 55.751, lon: 37.617 },
    radius_meters: 25,
    display_location: { lat: 55.751234, lon: 37.617456 },
    verified_location: { lat: 55.751234, lon: 37.617456 }
  },
  {
    spot_id: "trash-bin",
    kind: "trash",
    name: "Trash Bin",
    description: "Clean point near the path.",
    center: { lat: 55.752, lon: 37.618 },
    radius_meters: 10
  },
  {
    spot_id: "future-hidden",
    kind: "trade",
    name: "Future Trade Spot",
    description: "Non-MVP spot type.",
    center: { lat: 55.753, lon: 37.619 },
    radius_meters: 10
  }
];

test("spot map UI shows only active MVP social and trash spots on mobile map/list", () => {
  const state = frontend.createMapScreenState({
    characters: [],
    spots,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = frontend.renderMapScreenHtml(state);

  assert.equal(state.viewport.mobile, true);
  assert.equal(state.visibleSpotCount, 2);
  assert.deepEqual(state.spots.map((spot) => spot.spotId), ["social-yard", "trash-bin"]);
  assert.match(html, /data-testid="spot-list"/);
  assert.match(html, /Social Yard/);
  assert.match(html, /Trash Bin/);
  assert.equal(html.includes("Future Trade Spot"), false);
  assert.equal(JSON.stringify(state).includes("Future Trade Spot"), false);
});

test("far spot details expose only name and description", () => {
  const state = frontend.createMapScreenState({
    characters: [],
    spots,
    selectedSpotDetails: {
      spot: {
        spot_id: "trash-bin",
        kind: "trash",
        name: "Trash Bin",
        description: "мусор выбрасывать сюда",
        detail_level: "far",
        mvp_options: ["should_not_leak_when_far"]
      }
    },
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = frontend.renderMapScreenHtml(state);

  assert.equal(state.selectedSpot?.detailLevel, "far");
  assert.deepEqual(state.selectedSpot?.mvpOptions, []);
  assert.match(html, /мусор выбрасывать сюда/);
  assert.equal(html.includes("should_not_leak_when_far"), false);
});

test("nearby spot details show only MVP options supplied by injected contract", () => {
  const state = frontend.createMapScreenState({
    characters: [],
    spots,
    selectedSpotDetails: {
      spot: {
        spot_id: "trash-bin",
        kind: "trash",
        name: "Trash Bin",
        description: "Clean point near the path.",
        detail_level: "nearby",
        mvp_options: ["мусор выбрасывать сюда"]
      }
    },
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = frontend.renderMapScreenHtml(state);

  assert.equal(state.selectedSpot?.detailLevel, "nearby");
  assert.deepEqual(state.selectedSpot?.mvpOptions, ["мусор выбрасывать сюда"]);
  assert.match(html, /Nearby options available/);
  assert.match(html, /мусор выбрасывать сюда/);
});

test("spot UI does not expose display or verified location fields", () => {
  const state = frontend.createMapScreenState({
    characters: [],
    spots,
    selectedSpotDetails: {
      spot: {
        spot_id: "social-yard",
        kind: "social",
        name: "Social Yard",
        description: "Meet people without leaving the district.",
        detail_level: "nearby",
        mvp_options: ["join_social_spot"],
        display_location: { lat: 55.751234, lon: 37.617456 },
        verified_location: { lat: 55.751234, lon: 37.617456 }
      }
    },
    viewportWidth: 360,
    viewportHeight: 640
  });
  const html = frontend.renderMapScreenHtml(state);
  const serialized = JSON.stringify(state);

  assert.equal(html.includes("display_location"), false);
  assert.equal(html.includes("verified_location"), false);
  assert.equal(serialized.includes("display_location"), false);
  assert.equal(serialized.includes("verified_location"), false);
});
