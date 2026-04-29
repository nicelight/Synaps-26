import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const friendship = await import(pathToFileURL(path.join(root, "dist/frontend/src/features/friendship/index.js")).href);

test("friendship progress UI renders locked CTA with backend contract copy", () => {
  const state = friendship.createFriendshipState({
    progress: friendship.safeMockLockedFriendshipProgress,
    currentCharacterId: "00000000-0000-4000-8000-000000008101",
    userPremium: false,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = friendship.renderFriendshipHtml(state);

  assert.equal(state.screen, "friendship");
  assert.equal(state.viewport.mobile, true);
  assert.equal(state.viewport.bottomActionSafeArea, true);
  assert.equal(state.cta.enabled, false);
  assert.equal(state.cta.label, "Дружба закрыта");
  assert.equal(state.progress.firstCountText, "9/10 ваших сообщений");
  assert.equal(state.progress.secondCountText, "10/10 сообщений собеседника");
  assert.match(state.cta.reason, /10 сообщений/);
  assert.match(html, /data-testid="friendship-progress"/);
  assert.match(html, /data-testid="friendship-cta" disabled/);
  assert.match(html, /до 5 м/);
  assert.match(html, /не старше 10 сек/);
  assert.match(friendship.friendshipCss, /100svh/);
  assert.match(friendship.friendshipCss, /env\(safe-area-inset-bottom/);
});

test("unlocked friendship CTA uses injected client command contract with operation_id", async () => {
  const calls = [];
  const client = {
    ...friendship.createSafeMockFriendshipClient({ progress: friendship.safeMockUnlockedFriendshipProgress }),
    createFriendshipRequest: async (request) => {
      calls.push(request);
      return {
        request: friendship.safeMockFriendshipRequest,
        idempotency: { operation_id: request.operation_id, replayed: false }
      };
    }
  };
  const state = friendship.createFriendshipState({
    progress: friendship.safeMockUnlockedFriendshipProgress,
    currentCharacterId: "00000000-0000-4000-8000-000000008101",
    userPremium: false,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const result = await friendship.startFriendshipHandshake({
    client,
    operationId: "00000000-0000-4000-8000-000000008901",
    requestId: "00000000-0000-4000-8000-000000008201",
    targetCharacterId: state.progress.targetCharacterId,
    unlock: friendship.createFriendshipHandshakeUnlockToken(state)
  });

  assert.equal(state.cta.enabled, true);
  assert.equal(state.cta.contract.requiresOperationId, true);
  assert.deepEqual(state.cta.contract.createRequestFields, ["operation_id", "request_id", "target_character_id", "chat_id"]);
  assert.equal(result.ok, true);
  assert.match(result.feedback.text, /5 м/);
  assert.deepEqual(calls, [{
    operation_id: "00000000-0000-4000-8000-000000008901",
    request_id: "00000000-0000-4000-8000-000000008201",
    target_character_id: "00000000-0000-4000-8000-000000008102",
    chat_id: "00000000-0000-4000-8000-000000005101"
  }]);
});

test("locked friendship progress cannot bypass CTA by passing chat_id directly", async () => {
  let called = false;
  const client = {
    ...friendship.createSafeMockFriendshipClient({ progress: friendship.safeMockLockedFriendshipProgress }),
    createFriendshipRequest: async () => {
      called = true;
      throw new Error("locked progress must not call request client");
    }
  };
  const state = friendship.createFriendshipState({
    progress: friendship.safeMockLockedFriendshipProgress,
    currentCharacterId: "00000000-0000-4000-8000-000000008101",
    userPremium: false,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const result = await friendship.startFriendshipHandshake({
    client,
    operationId: "00000000-0000-4000-8000-000000008906",
    requestId: "00000000-0000-4000-8000-000000008201",
    targetCharacterId: state.progress.targetCharacterId,
    chatId: friendship.safeMockLockedFriendshipProgress.progress.chat_id,
    unlock: friendship.createFriendshipHandshakeUnlockToken(state)
  });
  const forgedTokenResult = await friendship.startFriendshipHandshake({
    client,
    operationId: "00000000-0000-4000-8000-000000008908",
    requestId: "00000000-0000-4000-8000-000000008201",
    targetCharacterId: state.progress.targetCharacterId,
    unlock: {
      source: "friendship-progress-unlock",
      buttonState: "progress_unlocked",
      unlocked: true,
      chatId: friendship.safeMockLockedFriendshipProgress.progress.chat_id,
      targetCharacterId: state.progress.targetCharacterId
    }
  });

  assert.equal(state.cta.enabled, false);
  assert.equal(friendship.createFriendshipHandshakeUnlockToken(state), null);
  assert.equal(result.ok, false);
  assert.equal(result.feedback.code, "FRIENDSHIP_NOT_IN_SAME_GLADE_CHAT");
  assert.equal(forgedTokenResult.ok, false);
  assert.equal(forgedTokenResult.feedback.code, "FRIENDSHIP_NOT_IN_SAME_GLADE_CHAT");
  assert.equal(called, false);
});

test("handshake confirmation UI explains distance and freshness without direct coordinates", async () => {
  const calls = [];
  const client = {
    ...friendship.createSafeMockFriendshipClient(),
    confirmFriendshipRequest: async (requestId, request) => {
      calls.push({ requestId, request });
      return {
        friendship: friendship.safeMockFriendship,
        idempotency: { operation_id: request.operation_id, replayed: false }
      };
    }
  };
  const state = friendship.createFriendshipState({
    progress: friendship.safeMockUnlockedFriendshipProgress,
    pendingRequest: {
      ...friendship.safeMockFriendshipRequest,
      action_required_by_character_id: "00000000-0000-4000-8000-000000008101"
    },
    currentCharacterId: "00000000-0000-4000-8000-000000008101",
    userPremium: false,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = friendship.renderFriendshipHtml(state);
  const result = await friendship.confirmFriendshipHandshake({
    client,
    requestId: friendship.safeMockFriendshipRequest.request_id,
    operationId: "00000000-0000-4000-8000-000000008902"
  });

  assert.equal(state.handshake.actionRequired, true);
  assert.match(state.handshake.statusText, /Подтвердите сейчас/);
  assert.match(html, /до 5 м/);
  assert.match(html, /не старше 10 сек/);
  assert.equal(html.includes("latitude"), false);
  assert.equal(html.includes("longitude"), false);
  assert.equal(result.ok, true);
  assert.deepEqual(calls, [{
    requestId: "00000000-0000-4000-8000-000000008201",
    request: { operation_id: "00000000-0000-4000-8000-000000008902" }
  }]);
});

test("handshake errors surface backend distance and freshness copy", async () => {
  const distanceClient = {
    ...friendship.createSafeMockFriendshipClient(),
    confirmFriendshipRequest: async () => {
      throw new friendship.FriendshipClientError("HANDSHAKE_DISTANCE_REQUIRED", "too far");
    }
  };
  const freshnessClient = {
    ...friendship.createSafeMockFriendshipClient(),
    confirmFriendshipRequest: async () => {
      throw new friendship.FriendshipClientError("LOCATION_FRESHNESS_REQUIRED", "stale");
    }
  };

  const distance = await friendship.confirmFriendshipHandshake({
    client: distanceClient,
    requestId: friendship.safeMockFriendshipRequest.request_id,
    operationId: "00000000-0000-4000-8000-000000008903"
  });
  const freshness = await friendship.confirmFriendshipHandshake({
    client: freshnessClient,
    requestId: friendship.safeMockFriendshipRequest.request_id,
    operationId: "00000000-0000-4000-8000-000000008904"
  });

  assert.equal(distance.ok, false);
  assert.equal(distance.feedback.code, "HANDSHAKE_DISTANCE_REQUIRED");
  assert.match(distance.feedback.text, /5 м/);
  assert.equal(freshness.ok, false);
  assert.equal(freshness.feedback.code, "LOCATION_FRESHNESS_REQUIRED");
  assert.match(freshness.feedback.text, /10 сек/);
});

test("non-premium removal is denied and admin removal hook is contract-only disabled", async () => {
  let called = false;
  const hook = friendship.createFriendshipAdminRemovalHook({ role: "super_admin", backendEnabled: false });
  const state = friendship.createFriendshipState({
    progress: friendship.safeMockUnlockedFriendshipProgress,
    friends: { friends: [friendship.safeMockFriendship] },
    currentCharacterId: "00000000-0000-4000-8000-000000008101",
    userPremium: false,
    adminRole: "super_admin",
    adminRemovalBackendEnabled: false,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const result = await friendship.removeFriendViaAdminHook({
    client: {
      removeFriend: async () => {
        called = true;
        throw new Error("should not call disabled admin hook");
      }
    },
    hook,
    friendCharacterId: friendship.safeMockFriendship.friend_character_id,
    operationId: "00000000-0000-4000-8000-000000008905"
  });

  assert.equal(state.removal.selfRemoveEnabled, false);
  assert.match(state.removal.selfRemoveReason, /premium/);
  assert.equal(state.removal.adminHook.enabled, false);
  assert.equal(state.removal.adminHook.roleAllowed, true);
  assert.equal(state.removal.adminHook.backendEnabled, false);
  assert.deepEqual(state.removal.adminHook.requestFields, ["operation_id", "reason_code"]);
  assert.equal(result.ok, false);
  assert.equal(result.feedback.code, "ADMIN_REMOVAL_DISABLED");
  assert.equal(called, false);
});

test("admin removal hook ignores frontend backendEnabled bypass while backend foundation is absent", async () => {
  let called = false;
  const hook = friendship.createFriendshipAdminRemovalHook({ role: "super_admin", backendEnabled: true });
  const state = friendship.createFriendshipState({
    progress: friendship.safeMockUnlockedFriendshipProgress,
    friends: { friends: [friendship.safeMockFriendship] },
    currentCharacterId: "00000000-0000-4000-8000-000000008101",
    userPremium: false,
    adminRole: "super_admin",
    adminRemovalBackendEnabled: true,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const result = await friendship.removeFriendViaAdminHook({
    client: {
      removeFriend: async () => {
        called = true;
        throw new Error("frontend backendEnabled must not enable admin removal");
      }
    },
    hook,
    friendCharacterId: friendship.safeMockFriendship.friend_character_id,
    operationId: "00000000-0000-4000-8000-000000008907"
  });

  assert.equal(hook.enabled, false);
  assert.equal(hook.roleAllowed, true);
  assert.equal(hook.backendEnabled, false);
  assert.equal(state.removal.adminHook.enabled, false);
  assert.equal(state.removal.adminHook.backendEnabled, false);
  assert.match(state.removal.adminHook.reason, /backend\/admin foundation/);
  assert.ok(state.diagnostics.includes("friendship-admin-removal-backend-foundation-absent"));
  assert.equal(result.ok, false);
  assert.equal(result.feedback.code, "ADMIN_REMOVAL_DISABLED");
  assert.equal(called, false);
});
