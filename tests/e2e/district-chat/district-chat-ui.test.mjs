import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const frontend = await import(pathToFileURL(path.join(root, "dist/frontend/src/index.js")).href);

test("district chat renders persistent history and mobile-safe composer", () => {
  const state = frontend.createDistrictChatState({
    current: frontend.safeMockCurrentDistrict,
    messages: frontend.safeMockDistrictMessages,
    localChatModeLabel: "Глейд открыт рядом",
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = frontend.renderDistrictChatHtml(state);

  assert.equal(state.screen, "district-chat");
  assert.equal(state.district.title, "Северный квартал");
  assert.equal(state.composer.disabled, false);
  assert.equal(state.composer.contract.requiresOperationId, true);
  assert.deepEqual(state.composer.contract.requestFields, ["operation_id", "message_id", "message_type", "body"]);
  assert.equal(state.messages.length, 2);
  assert.equal(state.viewport.mobile, true);
  assert.equal(state.viewport.bottomActionSafeArea, true);
  assert.match(html, /data-testid="district-composer"/);
  assert.match(html, /Глейд открыт рядом/);
  assert.match(html, /Кто видел двор после дождя/);
  assert.match(frontend.districtChatCss, /100svh/);
  assert.match(frontend.districtChatCss, /env\(safe-area-inset-bottom/);
});

test("district message send uses injected client and backend composer contract", async () => {
  const calls = [];
  const client = {
    fetchCurrentDistrict: async () => frontend.safeMockCurrentDistrict,
    fetchDistrictMessages: async () => frontend.safeMockDistrictMessages,
    sendDistrictMessage: async (districtId, request) => {
      calls.push({ districtId, request });
      return {
        id: request.message_id,
        chat_type: "district",
        chat_id: "00000000-0000-4000-8000-000000007101",
        author_character_id: "character-me",
        author: null,
        message_type: "text",
        body: request.body,
        media_url: null,
        media_expires_at: null,
        preview_text: request.body,
        created_at: "2026-04-29T00:02:00.000Z",
        revision: "3",
        idempotency: {
          operation_id: request.operation_id,
          replayed: false
        }
      };
    }
  };

  const result = await frontend.sendDistrictChatMessage({
    client,
    districtId: "00000000-0000-4000-8000-000000007001",
    operationId: "00000000-0000-4000-8000-000000007901",
    messageId: "00000000-0000-4000-8000-000000007301",
    body: "  Соседи, я во дворе.  "
  });

  assert.equal(result.ok, true);
  assert.equal(result.feedback.kind, "sent");
  assert.deepEqual(calls, [{
    districtId: "00000000-0000-4000-8000-000000007001",
    request: {
      operation_id: "00000000-0000-4000-8000-000000007901",
      message_id: "00000000-0000-4000-8000-000000007301",
      message_type: "text",
      body: "Соседи, я во дворе."
    }
  }]);
});

test("district send-denied feedback exposes text and cheap CSS animation model", async () => {
  const client = frontend.createSafeMockDistrictChatClient({ deniedCode: "LOCATION_NOT_IN_DISTRICT" });
  const result = await frontend.sendDistrictChatMessage({
    client,
    districtId: "00000000-0000-4000-8000-000000007001",
    operationId: "00000000-0000-4000-8000-000000007902",
    messageId: "00000000-0000-4000-8000-000000007302",
    body: "пишу из другого района"
  });
  const state = frontend.createDistrictChatState({
    current: frontend.safeMockCurrentDistrict,
    messages: frontend.safeMockDistrictMessages,
    sendFeedback: result.feedback,
    viewportWidth: 360,
    viewportHeight: 640
  });
  const html = frontend.renderDistrictChatHtml(state);

  assert.equal(result.ok, false);
  assert.equal(result.feedback.kind, "denied");
  assert.equal(result.feedback.animation, "send-denied-shake");
  assert.equal(result.feedback.code, "LOCATION_NOT_IN_DISTRICT");
  assert.match(result.feedback.text, /вне этого района/);
  assert.match(html, /data-testid="district-send-feedback"/);
  assert.match(html, /data-animation="send-denied-shake"/);
  assert.match(frontend.districtChatCss, /@keyframes synaps-send-denied/);
});

test("district chat blocks stale outside accuracy and denied write states without geolocation API", () => {
  const states = [
    ["stale", frontend.districtDeniedCopy.stale],
    ["outside", frontend.districtDeniedCopy.outside],
    ["accuracy-low", frontend.districtDeniedCopy.accuracyLow],
    ["denied", frontend.districtDeniedCopy.denied]
  ];

  for (const [writeState, copy] of states) {
    const state = frontend.createDistrictChatState({
      current: {
        district: frontend.safeMockCurrentDistrict.district,
        write_access: { state: writeState }
      },
      messages: frontend.safeMockDistrictMessages,
      viewportWidth: 390,
      viewportHeight: 740
    });
    const html = frontend.renderDistrictChatHtml(state);

    assert.equal(state.composer.disabled, true);
    assert.equal(state.composer.placeholder, copy);
    assert.match(html, /disabled aria-disabled="true"/);
    assert.equal(html.includes("navigator.geolocation"), false);
  }
});
