import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("MVP status topics include the required vocabulary in order", () => {
  assert.deepEqual(
    backend.mvpStatusTopics.map((topic) => topic.title),
    ["школа", "студенты", "тусовочка", "увлечения", "взаимопомощь", "философия"]
  );
  assert.deepEqual(
    backend.mvpStatusTopics.map((topic) => topic.key),
    ["school", "students", "party", "hobbies", "mutual_help", "philosophy"]
  );
});

test("status topics response exposes only active topics and presets", () => {
  const inactivePreset = { ...backend.mvpStatusPresets[0], id: "inactive-preset", isActive: false };
  const inactiveTopic = { ...backend.mvpStatusTopics[0], id: "inactive-topic", key: "school", isActive: false };
  const response = backend.getStatusTopicsResponse(
    [...backend.mvpStatusTopics, inactiveTopic],
    [...backend.mvpStatusPresets, inactivePreset]
  );

  assert.equal(response.topics.length, 6);
  assert.equal(response.topics.every((topic) => topic.presets.length >= 1), true);
  assert.equal(response.topics.some((topic) => topic.id === "inactive-topic"), false);
  assert.equal(response.topics.some((topic) => topic.presets.some((preset) => preset.id === "inactive-preset")), false);
});

test("inactive status preset cannot be selected", () => {
  const inactivePreset = { ...backend.mvpStatusPresets[0], isActive: false };

  assert.throws(
    () => backend.assertStatusPresetSelectable(inactivePreset.id, [inactivePreset]),
    { code: "STATUS_PRESET_INACTIVE" }
  );
  assert.throws(
    () => backend.selectPresetStatus({ presetId: inactivePreset.id, presets: [inactivePreset] }),
    { code: "STATUS_PRESET_INACTIVE" }
  );
});

test("preset selection also requires an active owning topic", () => {
  const inactiveTopic = { ...backend.mvpStatusTopics[0], isActive: false };

  assert.throws(
    () => backend.assertActiveStatusPresetSelection(backend.mvpStatusPresets[0].id, [inactiveTopic], backend.mvpStatusPresets),
    { code: "STATUS_TOPIC_INACTIVE" }
  );
  assert.throws(
    () => backend.selectPresetStatus({
      presetId: backend.mvpStatusPresets[0].id,
      topics: [inactiveTopic],
      presets: backend.mvpStatusPresets
    }),
    { code: "STATUS_TOPIC_INACTIVE" }
  );
});

test("custom status gate requires family membership or at least seven friends", () => {
  assert.equal(backend.canUseCustomStatus({ hasActiveFamilyMembership: false, establishedFriendsCount: 6 }), false);
  assert.equal(backend.canUseCustomStatus({ hasActiveFamilyMembership: true, establishedFriendsCount: 0 }), true);
  assert.equal(backend.canUseCustomStatus({ hasActiveFamilyMembership: false, establishedFriendsCount: 7 }), true);

  assert.throws(
    () => backend.createCustomCurrentStatus("coffee nearby", { hasActiveFamilyMembership: false, establishedFriendsCount: 6 }),
    { code: "CUSTOM_STATUS_LOCKED" }
  );
});

test("custom status normalizes text and rejects blank values", () => {
  const currentStatus = backend.createCustomCurrentStatus("  coffee   nearby  ", {
    hasActiveFamilyMembership: false,
    establishedFriendsCount: 7
  });

  assert.equal(currentStatus.text, "coffee nearby");
  assert.equal(currentStatus.isCustom, true);
  assert.throws(
    () => backend.createCustomCurrentStatus("   ", { hasActiveFamilyMembership: true, establishedFriendsCount: 0 }),
    { code: "STATUS_REQUIRED" }
  );
});
