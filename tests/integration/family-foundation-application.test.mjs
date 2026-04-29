import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const now = new Date("2026-04-29T10:00:00.000Z");

function founders() {
  return ["char-1", "char-2", "char-3", "char-4", "char-5"].map((characterId, index) => ({
    characterId,
    confirmedAt: new Date(now.getTime() - (4 - index) * 1000),
    evidence: {
      evidenceKind: "verified_location",
      locationState: "clean",
      canAuthorizeExactActions: true,
      point: { latitude: 55 + index * 0.00001, longitude: 37 },
      capturedAt: now,
      accuracyMeters: 5
    }
  }));
}

function fullMesh() {
  const ids = ["char-1", "char-2", "char-3", "char-4", "char-5"];
  return ids.flatMap((firstCharacterId, left) => ids.slice(left + 1).map((secondCharacterId) => ({ firstCharacterId, secondCharacterId })));
}

function command(overrides = {}) {
  return {
    operation_id: "op-family-1",
    actorCharacterId: "char-1",
    familyId: "family-1",
    name: "Founders Grove",
    tag: "GROVE",
    founders: founders(),
    establishedFriendships: fullMesh(),
    now,
    ...overrides
  };
}

test("family creation command is idempotent by actor operation_id and emits safe family.created draft", () => {
  const store = backend.createInMemoryCreateFamilyIdempotencyStore();
  const first = backend.createFamilyCommand({ ...command(), idempotencyStore: store });
  const replay = backend.createFamilyCommand({ ...command(), idempotencyStore: store, establishedFriendships: [] });

  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(replay.decision.familyId, first.decision.familyId);
  assert.equal(first.outboxEventDraft.eventType, "family.created");
  assert.equal(first.outboxEventDraft.topicKey, "family:family-1");
  assert.deepEqual(Object.keys(first.outboxEventDraft.payload).sort(), [
    "action_required",
    "family_color",
    "family_id",
    "family_name",
    "family_tag",
    "member_character_ids",
    "occurred_at",
    "revision",
    "state"
  ].sort());
  assert.equal(JSON.stringify(first.outboxEventDraft.payload).includes("latitude"), false);
  assert.equal(JSON.stringify(first.outboxEventDraft.payload).includes("verified_location"), false);
});

test("family creation command rejects operation_id reuse with different client intent", () => {
  const store = backend.createInMemoryCreateFamilyIdempotencyStore();
  backend.createFamilyCommand({ ...command(), idempotencyStore: store });

  assert.throws(
    () => backend.createFamilyCommand({ ...command({ tag: "OTHER" }), idempotencyStore: store }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("family creation command requires operation_id", () => {
  assert.throws(
    () => backend.createFamilyCommand(command({ operation_id: "" })),
    { code: "OPERATION_ID_REQUIRED" }
  );
});

test("family creation command requires the actor to be one of the five founders", () => {
  assert.throws(
    () => backend.createFamilyCommand(command({ actorCharacterId: "char-outsider" })),
    { code: "FAMILY_ACTOR_NOT_FOUNDER" }
  );
});

function familyMember(overrides = {}) {
  return {
    familyId: "family-1",
    characterId: "char-1",
    state: "active",
    joinedAt: new Date("2026-04-28T10:00:00.000Z"),
    leaveRequestedAt: null,
    leaveAfter: null,
    leaveCancelledAt: null,
    leftAt: null,
    ...overrides
  };
}

function familyElder(overrides = {}) {
  return {
    familyId: "family-1",
    characterId: "char-1",
    state: "active",
    ...overrides
  };
}

function familyInvite(overrides = {}) {
  return {
    inviteId: "invite-1",
    familyId: "family-1",
    invitedCharacterId: "char-2",
    invitedByCharacterId: "char-1",
    state: "pending",
    createdAt: now,
    expiresAt: null,
    respondedAt: null,
    ...overrides
  };
}

test("family invite command is idempotent and emits safe self-topic action event", () => {
  const store = backend.createInMemoryFamilyMembershipIdempotencyStore();
  const first = backend.createFamilyInviteCommand({
    operation_id: "op-invite-1",
    familyId: "family-1",
    inviteId: "invite-1",
    actorCharacterId: "char-1",
    invitedCharacterId: "char-2",
    inviterMember: familyMember(),
    inviterElder: familyElder(),
    now,
    idempotencyStore: store
  });
  const replay = backend.createFamilyInviteCommand({
    operation_id: "op-invite-1",
    familyId: "family-1",
    inviteId: "invite-1",
    actorCharacterId: "char-1",
    invitedCharacterId: "char-2",
    inviterMember: null,
    inviterElder: null,
    now,
    idempotencyStore: store
  });

  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(first.outboxEventDraft.eventType, "family.invite_created");
  assert.equal(first.outboxEventDraft.topicKey, "character:char-2:self");
  assert.equal(JSON.stringify(first.outboxEventDraft.payload).includes("account_id"), false);
  assert.throws(
    () => backend.createFamilyInviteCommand({
      operation_id: "op-invite-1",
      familyId: "family-1",
      inviteId: "invite-2",
      actorCharacterId: "char-1",
      invitedCharacterId: "char-3",
      inviterMember: familyMember(),
      inviterElder: familyElder(),
      now,
      idempotencyStore: store
    }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("accept invite command is idempotent and creates active member without exposing private data", () => {
  const store = backend.createInMemoryFamilyMembershipIdempotencyStore();
  const first = backend.acceptFamilyInviteCommand({
    operation_id: "op-accept-1",
    actorCharacterId: "char-2",
    invite: familyInvite(),
    now,
    idempotencyStore: store
  });
  const replay = backend.acceptFamilyInviteCommand({
    operation_id: "op-accept-1",
    actorCharacterId: "char-2",
    invite: familyInvite({ state: "rejected" }),
    now,
    idempotencyStore: store
  });

  assert.equal(first.member.state, "active");
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(first.outboxEventDraft.eventType, "family.member_joined");
  assert.equal(first.outboxEventDraft.topicKey, "family:family-1");
  assert.equal(JSON.stringify(first.outboxEventDraft.payload).includes("telegram"), false);
});

test("reject and expire invite commands emit distinct invite lifecycle events", () => {
  const rejected = backend.rejectFamilyInviteCommand({
    operation_id: "op-reject-1",
    actorCharacterId: "char-2",
    invite: familyInvite(),
    now,
    idempotencyStore: backend.createInMemoryFamilyMembershipIdempotencyStore()
  });
  const expired = backend.expireFamilyInviteCommand({
    operation_id: "op-expire-1",
    invite: familyInvite({ expiresAt: new Date(now.getTime() - 1) }),
    now,
    idempotencyStore: backend.createInMemoryFamilyMembershipIdempotencyStore()
  });

  assert.equal(rejected.invite.state, "rejected");
  assert.equal(rejected.outboxEventDraft.eventType, "family.invite_rejected");
  assert.equal(rejected.outboxEventDraft.payload.action_required, false);
  assert.equal(expired.invite.state, "expired");
  assert.equal(expired.outboxEventDraft.eventType, "family.invite_expired");
  assert.equal(expired.outboxEventDraft.payload.action_required, false);
});

test("leave request, cancel and completion commands enforce countdown and idempotency", () => {
  const leaveStore = backend.createInMemoryFamilyMembershipIdempotencyStore();
  const requested = backend.requestFamilyLeaveCommand({
    operation_id: "op-leave-1",
    actorCharacterId: "char-1",
    member: familyMember(),
    now,
    idempotencyStore: leaveStore
  });

  assert.equal(requested.member.state, "leave_requested");
  assert.equal(requested.outboxEventDraft.eventType, "family.leave_requested");
  assert.throws(
    () => backend.completeFamilyLeaveCommand({ operation_id: "op-complete-early", actorCharacterId: "char-1", member: requested.member, now }),
    { code: "FAMILY_LEAVE_NOT_READY" }
  );

  const cancelStore = backend.createInMemoryFamilyMembershipIdempotencyStore();
  const cancelled = backend.cancelFamilyLeaveCommand({
    operation_id: "op-cancel-1",
    actorCharacterId: "char-1",
    member: requested.member,
    now: new Date(now.getTime() + 1000),
    idempotencyStore: cancelStore
  });
  assert.equal(cancelled.member.state, "active");

  const completed = backend.completeFamilyLeaveCommand({
    operation_id: "op-complete-1",
    actorCharacterId: "char-1",
    member: requested.member,
    now: new Date(now.getTime() + backend.familyLeaveDurationMs),
    idempotencyStore: backend.createInMemoryFamilyMembershipIdempotencyStore()
  });
  assert.equal(completed.member.state, "left");
  assert.equal(completed.outboxEventDraft.eventType, "family.member_left");
});
