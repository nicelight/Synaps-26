import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const glade = await import(pathToFileURL(path.join(root, "dist/frontend/src/features/glade-chat/index.js")).href);

test("glade chat renders visible list, active detail, marker and mobile-safe composer", () => {
  const state = glade.createGladeChatState({
    visible: glade.safeMockVisibleGladeChats,
    details: glade.safeMockGladeDetails,
    messages: glade.safeMockGladeMessages,
    selectedChatId: "00000000-0000-4000-8000-000000005101",
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = glade.renderGladeChatHtml(state);

  assert.equal(state.screen, "glade-chat");
  assert.equal(state.visibleChats.length, 2);
  assert.equal(state.selected.title, "У лип");
  assert.equal(state.marker.label, "2 в поляне");
  assert.equal(state.composer.maxLength, 4096);
  assert.equal(state.composer.contract.requiresOperationId, true);
  assert.deepEqual(state.composer.contract.requestFields, ["operation_id", "message_id", "message_type", "body"]);
  assert.equal(state.viewport.mobile, true);
  assert.equal(state.viewport.bottomActionSafeArea, true);
  assert.match(html, /data-testid="glade-list"/);
  assert.match(html, /data-testid="glade-detail"/);
  assert.match(html, /data-testid="glade-marker"/);
  assert.match(html, /data-testid="glade-composer"/);
  assert.match(glade.gladeChatCss, /100svh/);
  assert.match(glade.gladeChatCss, /env\(safe-area-inset-bottom/);
});

test("first message uses injected client, creates glade and explains activation", async () => {
  const calls = [];
  const client = {
    fetchVisibleGladeChats: async () => glade.safeMockVisibleGladeChats,
    fetchGladeChatDetails: async () => glade.safeMockGladeDetails,
    fetchGladeMessages: async () => glade.safeMockGladeMessages,
    createGladeChat: async (request) => {
      calls.push({ kind: "create", request });
      return { chat: glade.safeMockGladeDetails.chat, idempotency: { operation_id: request.operation_id, replayed: false } };
    },
    sendGladeMessage: async (chatId, request) => {
      calls.push({ kind: "send", chatId, request });
      return {
        chat_id: chatId,
        message: {
          message_id: request.message_id,
          author_character_id: "character-me",
          message_type: "text",
          body: request.body,
          created_at: "2026-04-29T00:04:00.000Z"
        },
        chat_state: "draft",
        idempotency: { operation_id: request.operation_id, replayed: false }
      };
    },
    pinGladeChat: async () => { throw new Error("not used"); },
    respondClosePrompt: async () => { throw new Error("not used"); }
  };

  const result = await glade.sendGladeChatMessage({
    client,
    chatId: null,
    operationId: "00000000-0000-4000-8000-000000005901",
    messageId: "00000000-0000-4000-8000-000000005301",
    body: "  Кто рядом у лип?  "
  });

  assert.equal(result.ok, true);
  assert.match(result.feedback.text, /Ответ активирует маркер/);
  assert.deepEqual(calls, [{
    kind: "create",
    request: {
      operation_id: "00000000-0000-4000-8000-000000005901",
      first_message_preview: "Кто рядом у лип?"
    }
  }, {
    kind: "send",
    chatId: "00000000-0000-4000-8000-000000005101",
    request: {
      operation_id: "00000000-0000-4000-8000-000000005901",
      message_id: "00000000-0000-4000-8000-000000005301",
      message_type: "text",
      body: "Кто рядом у лип?"
    }
  }]);
});

test("glade client guard blocks over 4096 characters before transport", async () => {
  let sent = false;
  const client = glade.createSafeMockGladeChatClient();
  const guardedClient = { ...client, sendGladeMessage: async () => { sent = true; throw new Error("should not send"); } };
  const result = await glade.sendGladeChatMessage({
    client: guardedClient,
    chatId: "00000000-0000-4000-8000-000000005101",
    operationId: "00000000-0000-4000-8000-000000005902",
    messageId: "00000000-0000-4000-8000-000000005302",
    body: "a".repeat(glade.gladeChatMessageMaxLength + 1)
  });

  assert.equal(result.ok, false);
  assert.equal(sent, false);
  assert.equal(result.feedback.code, "GLADE_MESSAGE_TOO_LONG");
  assert.match(result.feedback.text, /4096/);
});

test("glade media TTL copy renders without raw media URL", () => {
  const state = glade.createGladeChatState({
    visible: glade.safeMockVisibleGladeChats,
    details: glade.safeMockGladeDetails,
    messages: glade.safeMockGladeMessages,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = glade.renderGladeChatHtml(state);

  assert.match(html, /Медиа видно 5 минут/);
  assert.match(html, /Медиа image: доступно/);
  assert.equal(html.includes("raw-media-should-not-render"), false);
  assert.equal(html.includes("https://cdn.example.invalid"), false);
});

test("glade pin limit feedback is client-visible and cheap", async () => {
  const feedback = await glade.pinGladeMessage({
    client: glade.createSafeMockGladeChatClient(),
    chatId: "00000000-0000-4000-8000-000000005101",
    operationId: "00000000-0000-4000-8000-000000005903",
    messageId: "00000000-0000-4000-8000-000000005201",
    title: "У лип",
    existingPinnedCountForViewer: 5
  });

  assert.equal(feedback.kind, "denied");
  assert.equal(feedback.code, "GLADE_PIN_LIMIT_REACHED");
  assert.match(feedback.text, /Лимит закреплений/);
  assert.match(glade.gladeChatCss, /@keyframes synaps-glade-denied/);
});

test("glade close prompt state model renders inactivity prompt and response payload", async () => {
  const calls = [];
  const client = { ...glade.createSafeMockGladeChatClient({ details: glade.safeMockClosePromptGladeDetails }), respondClosePrompt: async (chatId, request) => {
    calls.push({ chatId, request });
    return { chat: glade.safeMockGladeDetails.chat, idempotency: { operation_id: request.operation_id, replayed: false } };
  } };
  const state = glade.createGladeChatState({
    visible: glade.safeMockVisibleGladeChats,
    details: glade.safeMockClosePromptGladeDetails,
    messages: glade.safeMockGladeMessages,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = glade.renderGladeChatHtml(state);
  const feedback = await glade.respondGladeClosePrompt({
    client,
    chatId: "00000000-0000-4000-8000-000000005101",
    operationId: "00000000-0000-4000-8000-000000005904",
    keepOpen: true
  });

  assert.match(html, /data-testid="glade-close-prompt"/);
  assert.match(html, /Нет активности 5 минут/);
  assert.equal(feedback.kind, "sent");
  assert.deepEqual(calls, [{
    chatId: "00000000-0000-4000-8000-000000005101",
    request: {
      operation_id: "00000000-0000-4000-8000-000000005904",
      keep_open: true
    }
  }]);
});

test("collapsed glade hides sheet and reopens from marker model", () => {
  const state = glade.createGladeChatState({
    visible: glade.safeMockVisibleGladeChats,
    details: glade.safeMockGladeDetails,
    messages: glade.safeMockGladeMessages,
    collapsed: true,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = glade.renderGladeChatHtml(state);

  assert.equal(state.collapsed, true);
  assert.equal(state.marker.reopenText, "Открыть");
  assert.match(html, /synaps-glade--collapsed/);
  assert.match(html, /data-testid="glade-marker"/);
});
