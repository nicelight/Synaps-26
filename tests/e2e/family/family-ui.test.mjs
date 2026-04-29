import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const family = await import(pathToFileURL(path.join(root, "dist/frontend/src/features/family/index.js")).href);

test("family creation UI requires exactly five founders and renders mobile-safe contract", () => {
  const founderIds = family.safeMockReadyFounderCheck.candidates.map((candidate) => candidate.character_id);
  const state = family.createFamilyState({
    founderCheck: family.safeMockReadyFounderCheck,
    founderCharacterIds: founderIds,
    currentFamily: null,
    members: [],
    invites: [],
    currentCharacterId: founderIds[0],
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = family.renderFamilyHtml(state);

  assert.equal(state.screen, "family");
  assert.equal(state.viewport.mobile, true);
  assert.equal(state.viewport.bottomActionSafeArea, true);
  assert.equal(state.foundation.contract.founderCount, 5);
  assert.equal(state.foundation.canCreate, true);
  assert.equal(state.foundation.founderCountText, "5/5 основателей");
  assert.equal(state.foundation.friendshipMeshText, "10/10 связей дружбы");
  assert.deepEqual(state.foundation.contract.createRequestFields, ["operation_id", "name", "tag", "type", "founder_character_ids"]);
  assert.match(html, /data-testid="family-foundation"/);
  assert.match(html, /Создать белую семью/);
  assert.match(family.familyCss, /100svh/);
  assert.match(family.familyCss, /env\(safe-area-inset-bottom/);
});

test("family creation command uses injected client and operation_id without location proof", async () => {
  const calls = [];
  const founderIds = family.safeMockReadyFounderCheck.candidates.map((candidate) => candidate.character_id);
  const client = {
    ...family.createSafeMockFamilyClient(),
    createFamily: async (request) => {
      calls.push(request);
      return {
        family: { ...family.safeMockWhiteFamily, name: request.name, tag: request.tag, type: request.type, color: request.type },
        idempotency: { operation_id: request.operation_id, replayed: false }
      };
    }
  };

  const result = await family.createFamily({
    client,
    operationId: "00000000-0000-4000-8000-000000009901",
    name: " Белые липы ",
    tag: " lipa ",
    founderCharacterIds: founderIds,
    founderCheck: family.safeMockReadyFounderCheck
  });

  assert.equal(result.ok, true);
  assert.deepEqual(calls, [{
    operation_id: "00000000-0000-4000-8000-000000009901",
    name: "Белые липы",
    tag: "LIPA",
    type: "white",
    founder_character_ids: founderIds
  }]);
  assert.equal(JSON.stringify(calls).includes("latitude"), false);
  assert.equal(JSON.stringify(calls).includes("longitude"), false);
  assert.equal(JSON.stringify(calls).includes("verified_location"), false);
});

test("family creation stays locked for non-five founder selection", async () => {
  let called = false;
  const founderIds = family.safeMockNotReadyFounderCheck.candidates.map((candidate) => candidate.character_id);
  const state = family.createFamilyState({
    founderCheck: family.safeMockNotReadyFounderCheck,
    founderCharacterIds: founderIds,
    currentFamily: null,
    members: [],
    invites: [],
    currentCharacterId: founderIds[0],
    viewportWidth: 390,
    viewportHeight: 740
  });
  const result = await family.createFamily({
    client: {
      ...family.createSafeMockFamilyClient(),
      createFamily: async () => {
        called = true;
        throw new Error("locked creation must not call client");
      }
    },
    operationId: "00000000-0000-4000-8000-000000009902",
    name: "Не готово",
    tag: "NOPE",
    founderCharacterIds: founderIds,
    founderCheck: family.safeMockNotReadyFounderCheck
  });

  assert.equal(state.foundation.canCreate, false);
  assert.match(state.foundation.reason, /ровно 5/);
  assert.equal(result.ok, false);
  assert.equal(result.feedback.code, "FAMILY_FOUNDERS_COUNT_INVALID");
  assert.equal(called, false);
});

test("family roles and system family display elder/member without governance or congress UI", () => {
  const state = family.createFamilyState({
    currentFamily: family.safeMockSystemFamily,
    founderCheck: family.safeMockReadyFounderCheck,
    founderCharacterIds: family.safeMockReadyFounderCheck.candidates.map((candidate) => candidate.character_id),
    members: [family.safeMockElder, family.safeMockMember],
    invites: [],
    currentCharacterId: family.safeMockElder.character_id,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = family.renderFamilyHtml(state);

  assert.equal(state.foundation.typeLabel, "Государство");
  assert.equal(state.members[0].roleLabel, "старейшина");
  assert.equal(state.members[1].roleLabel, "участник");
  assert.match(html, /Государство/);
  assert.equal(html.includes("vote"), false);
  assert.equal(html.includes("congress"), false);
});

test("family invite accept and reject use safe injected client operation_id", async () => {
  const calls = [];
  const client = {
    ...family.createSafeMockFamilyClient(),
    acceptInvite: async (familyId, inviteId, request) => {
      calls.push({ action: "accept", familyId, inviteId, request });
      return { invite: { ...family.safeMockPendingFamilyInvite, state: "accepted" }, member: family.safeMockMember, idempotency: { operation_id: request.operation_id, replayed: false } };
    },
    rejectInvite: async (familyId, inviteId, request) => {
      calls.push({ action: "reject", familyId, inviteId, request });
      return { invite: { ...family.safeMockPendingFamilyInvite, state: "rejected" }, idempotency: { operation_id: request.operation_id, replayed: false } };
    }
  };
  const state = family.createFamilyState({
    currentFamily: family.safeMockWhiteFamily,
    founderCheck: family.safeMockReadyFounderCheck,
    founderCharacterIds: family.safeMockReadyFounderCheck.candidates.map((candidate) => candidate.character_id),
    members: [family.safeMockElder],
    invites: [family.safeMockPendingFamilyInvite],
    currentCharacterId: family.safeMockPendingFamilyInvite.invited_character_id,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = family.renderFamilyHtml(state);
  const accepted = await family.acceptFamilyInvite({
    client,
    familyId: family.safeMockPendingFamilyInvite.family_id,
    inviteId: family.safeMockPendingFamilyInvite.invite_id,
    operationId: "00000000-0000-4000-8000-000000009903"
  });
  const rejected = await family.rejectFamilyInvite({
    client,
    familyId: family.safeMockPendingFamilyInvite.family_id,
    inviteId: family.safeMockPendingFamilyInvite.invite_id,
    operationId: "00000000-0000-4000-8000-000000009904"
  });

  assert.equal(state.invites[0].actionRequired, true);
  assert.deepEqual(state.invites[0].contract.requestFields, ["operation_id"]);
  assert.match(html, /data-testid="family-invite"/);
  assert.equal(accepted.ok, true);
  assert.equal(rejected.ok, true);
  assert.deepEqual(calls, [{
    action: "accept",
    familyId: family.safeMockPendingFamilyInvite.family_id,
    inviteId: family.safeMockPendingFamilyInvite.invite_id,
    request: { operation_id: "00000000-0000-4000-8000-000000009903" }
  }, {
    action: "reject",
    familyId: family.safeMockPendingFamilyInvite.family_id,
    inviteId: family.safeMockPendingFamilyInvite.invite_id,
    request: { operation_id: "00000000-0000-4000-8000-000000009904" }
  }]);
});

test("family leave request cancel and completed states are visible", async () => {
  const calls = [];
  const client = {
    ...family.createSafeMockFamilyClient(),
    requestLeave: async (familyId, request) => {
      calls.push({ action: "request", familyId, request });
      return { member: family.safeMockLeavingMember, idempotency: { operation_id: request.operation_id, replayed: false } };
    },
    cancelLeave: async (familyId, request) => {
      calls.push({ action: "cancel", familyId, request });
      return { member: family.safeMockMember, idempotency: { operation_id: request.operation_id, replayed: false } };
    }
  };
  const requestedState = family.createFamilyState({
    currentFamily: family.safeMockWhiteFamily,
    founderCheck: family.safeMockReadyFounderCheck,
    founderCharacterIds: family.safeMockReadyFounderCheck.candidates.map((candidate) => candidate.character_id),
    members: [family.safeMockLeavingMember],
    invites: [],
    currentCharacterId: family.safeMockLeavingMember.character_id,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const completedState = family.createFamilyState({
    currentFamily: family.safeMockWhiteFamily,
    founderCheck: family.safeMockReadyFounderCheck,
    founderCharacterIds: family.safeMockReadyFounderCheck.candidates.map((candidate) => candidate.character_id),
    members: [{ ...family.safeMockMember, state: "left" }],
    invites: [],
    currentCharacterId: family.safeMockMember.character_id,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const requestedHtml = family.renderFamilyHtml(requestedState);
  const completedHtml = family.renderFamilyHtml(completedState);
  const requestResult = await family.requestFamilyLeave({ client, familyId: family.safeMockWhiteFamily.family_id, operationId: "00000000-0000-4000-8000-000000009905" });
  const cancelResult = await family.cancelFamilyLeave({ client, familyId: family.safeMockWhiteFamily.family_id, operationId: "00000000-0000-4000-8000-000000009906" });

  assert.equal(requestedState.leave.state, "requested");
  assert.equal(requestedState.leave.cancelEnabled, true);
  assert.equal(requestedState.leave.contract.durationDays, 7);
  assert.match(requestedHtml, /data-state="requested"/);
  assert.match(requestedHtml, /7 дней/);
  assert.equal(completedState.leave.state, "completed");
  assert.equal(completedState.leave.completeVisible, true);
  assert.match(completedHtml, /data-state="completed"/);
  assert.equal(requestResult.ok, true);
  assert.equal(cancelResult.ok, true);
  assert.deepEqual(calls, [{
    action: "request",
    familyId: family.safeMockWhiteFamily.family_id,
    request: { operation_id: "00000000-0000-4000-8000-000000009905" }
  }, {
    action: "cancel",
    familyId: family.safeMockWhiteFamily.family_id,
    request: { operation_id: "00000000-0000-4000-8000-000000009906" }
  }]);
});

test("family UI does not expose exact coordinates location proof or geolocation API", () => {
  const state = family.createFamilyState({
    currentFamily: family.safeMockWhiteFamily,
    founderCheck: family.safeMockReadyFounderCheck,
    founderCharacterIds: family.safeMockReadyFounderCheck.candidates.map((candidate) => candidate.character_id),
    members: [family.safeMockElder, family.safeMockMember],
    invites: [family.safeMockPendingFamilyInvite],
    currentCharacterId: family.safeMockMember.character_id,
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = family.renderFamilyHtml(state);
  const serialized = JSON.stringify(state) + html;

  assert.equal(serialized.includes("latitude"), false);
  assert.equal(serialized.includes("longitude"), false);
  assert.equal(serialized.includes("lat"), false);
  assert.equal(serialized.includes("lon"), false);
  assert.equal(serialized.includes("verified_location"), false);
  assert.equal(serialized.includes("location_proof"), false);
  assert.equal(serialized.includes("navigator.geolocation"), false);
});
