import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const frontend = await import(pathToFileURL(path.join(root, "dist/frontend/src/index.js")).href);

test("status picker renders active topics and preset choices for mobile", () => {
  const state = frontend.createStatusPickerState({
    topics: frontend.safeMockStatusTopics,
    customStatusUnlocked: false,
    selectedPresetId: "00000000-0000-4000-8000-000000003103",
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = frontend.renderStatusPickerHtml(state);

  assert.equal(state.screen, "status-picker");
  assert.equal(state.topics.length, 6);
  assert.equal(state.selectedStatusText, "тусовочка");
  assert.equal(state.viewport.mobile, true);
  assert.equal(state.viewport.bottomActionSafeArea, true);
  assert.match(html, /data-testid="status-preset"/);
  assert.match(html, /aria-pressed="true">тусовочка/);
  assert.match(frontend.statusPickerCss, /100svh/);
  assert.match(frontend.statusPickerCss, /env\(safe-area-inset-bottom/);
});

test("preset selection uses injected mutation client contract", async () => {
  const calls = [];
  const client = {
    fetchStatusTopics: async () => frontend.safeMockStatusTopics,
    setCurrentStatus: async (request) => {
      calls.push(request);
      return {
        character_id: "character-1",
        current_status: {
          type: "preset",
          topic_id: "00000000-0000-4000-8000-000000003002",
          preset_id: request.preset_id,
          text: "студенты",
          is_custom: false
        },
        custom_status_unlocked: false,
        revision: "2"
      };
    }
  };

  const response = await frontend.selectStatusPreset({
    client,
    presetId: "00000000-0000-4000-8000-000000003102",
    operationId: "00000000-0000-4000-8000-000000003999"
  });

  assert.deepEqual(calls, [{
    operation_id: "00000000-0000-4000-8000-000000003999",
    status_type: "preset",
    preset_id: "00000000-0000-4000-8000-000000003102"
  }]);
  assert.equal(response.current_status.text, "студенты");
});

test("custom status stays visible but locked with unlock explanation", async () => {
  const client = frontend.createSafeMockStatusPickerClient({ customStatusUnlocked: false });
  const state = await frontend.loadStatusPickerState(client, {
    customStatusUnlocked: false,
    viewportWidth: 360,
    viewportHeight: 640
  });
  const html = frontend.renderStatusPickerHtml(state);

  assert.equal(state.customStatus.visible, true);
  assert.equal(state.customStatus.locked, true);
  assert.equal(state.customStatus.unlockText, "Свой статус откроется после вступления в семью или 7 друзей.");
  assert.match(html, /data-testid="custom-status-gate"/);
  assert.match(html, /disabled aria-disabled="true"/);
  assert.match(html, /7 друзей/);

  await assert.rejects(
    () => client.setCurrentStatus({
      operation_id: "00000000-0000-4000-8000-000000003998",
      status_type: "custom",
      custom_text: "иду гулять"
    }),
    (error) => error.code === "CUSTOM_STATUS_LOCKED"
  );
});
