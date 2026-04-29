import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const now = new Date("2026-04-29T10:00:00.000Z");

function founders(overrides = {}) {
  const points = [
    [55, 37],
    [55.00003, 37],
    [55, 37.00003],
    [55.00002, 37.00002],
    [55.00001, 37.00001]
  ];
  return points.map(([latitude, longitude], index) => {
    const characterId = `char-${index + 1}`;
    return {
      characterId,
      confirmedAt: new Date(now.getTime() - (4 - index) * 1000),
      evidence: {
        evidenceKind: "verified_location",
        locationState: "clean",
        canAuthorizeExactActions: true,
        point: { latitude, longitude },
        capturedAt: now,
        accuracyMeters: 5
      },
      ...overrides[characterId]
    };
  });
}

function fullMesh(ids = ["char-1", "char-2", "char-3", "char-4", "char-5"]) {
  const edges = [];
  for (let left = 0; left < ids.length; left += 1) {
    for (let right = left + 1; right < ids.length; right += 1) {
      edges.push({ firstCharacterId: ids[left], secondCharacterId: ids[right] });
    }
  }
  return edges;
}

function createInput(overrides = {}) {
  return {
    familyId: "family-1",
    name: "Founders Grove",
    tag: "GROVE",
    founders: founders(),
    establishedFriendships: fullMesh(),
    now,
    ...overrides
  };
}

test("creates a white family only from exactly five full-mesh founders in one verified place", () => {
  const decision = backend.createFamilyFoundation(createInput());

  assert.equal(decision.familyId, "family-1");
  assert.equal(decision.name, "Founders Grove");
  assert.equal(decision.tag, "GROVE");
  assert.equal(decision.type, "white");
  assert.deepEqual(decision.memberCharacterIds, ["char-1", "char-2", "char-3", "char-4", "char-5"]);
  assert.deepEqual(decision.elderCharacterIds, decision.memberCharacterIds);
});

test("rejects founder counts other than the normative five", () => {
  assert.throws(
    () => backend.createFamilyFoundation(createInput({ founders: founders().slice(0, 4), establishedFriendships: fullMesh(["char-1", "char-2", "char-3", "char-4"]) })),
    { code: "FAMILY_FOUNDERS_COUNT_INVALID" }
  );
});

test("rejects incomplete founder full mesh", () => {
  assert.throws(
    () => backend.createFamilyFoundation(createInput({ establishedFriendships: fullMesh().slice(0, 9) })),
    { code: "FAMILY_FOUNDERS_NOT_FULL_MESH" }
  );
});

test("validates family name, tag, reserved values and taken tags", () => {
  assert.throws(() => backend.createFamilyFoundation(createInput({ name: "x" })), { code: "FAMILY_NAME_INVALID" });
  assert.throws(() => backend.createFamilyFoundation(createInput({ tag: "NO" })), { code: "FAMILY_TAG_INVALID" });
  assert.throws(() => backend.createFamilyFoundation(createInput({ name: "Государство" })), { code: "FAMILY_NAME_RESERVED" });
  assert.throws(() => backend.createFamilyFoundation(createInput({ tag: "GRAY" })), { code: "FAMILY_TAG_RESERVED" });
  assert.throws(() => backend.createFamilyFoundation(createInput({ existingFamilyTags: ["grove"] })), { code: "FAMILY_TAG_TAKEN" });
  assert.throws(() => backend.createFamilyFoundation(createInput({ type: "gray" })), { code: "FAMILY_TYPE_RESERVED" });
});

test("rejects stale, inaccurate, suspicious, denied and display-only founder location", () => {
  assert.throws(
    () => backend.createFamilyFoundation(createInput({
      founders: founders({ "char-1": { evidence: { ...founders()[0].evidence, capturedAt: new Date(now.getTime() - 10_001) } } })
    })),
    { code: "FAMILY_FOUNDERS_LOCATION_STALE" }
  );
  assert.throws(
    () => backend.createFamilyFoundation(createInput({
      founders: founders({ "char-1": { evidence: { ...founders()[0].evidence, accuracyMeters: 26 } } })
    })),
    { code: "FAMILY_FOUNDERS_LOCATION_ACCURACY_LOW" }
  );
  assert.throws(
    () => backend.createFamilyFoundation(createInput({
      founders: founders({ "char-1": { evidence: { ...founders()[0].evidence, locationState: "suspicious" } } })
    })),
    { code: "FAMILY_FOUNDERS_LOCATION_SUSPICIOUS" }
  );
  assert.throws(
    () => backend.createFamilyFoundation(createInput({
      founders: founders({ "char-1": { evidence: { ...founders()[0].evidence, locationState: "denied" } } })
    })),
    { code: "FAMILY_FOUNDERS_LOCATION_STALE" }
  );
  assert.throws(
    () => backend.createFamilyFoundation(createInput({
      founders: founders({ "char-1": { evidence: { ...founders()[0].evidence, evidenceKind: "display_location" } } })
    })),
    { code: "FAMILY_FOUNDERS_VERIFIED_LOCATION_REQUIRED" }
  );
});

test("rejects founders outside distance and synchronization windows", () => {
  assert.throws(
    () => backend.createFamilyFoundation(createInput({
      founders: founders({ "char-5": { evidence: { ...founders()[4].evidence, point: { latitude: 55.001, longitude: 37 } } } })
    })),
    { code: "FAMILY_FOUNDERS_NOT_IN_ONE_PLACE" }
  );
  assert.throws(
    () => backend.createFamilyFoundation(createInput({
      founders: founders({ "char-1": { confirmedAt: new Date(now.getTime() - 30_001) } })
    })),
    { code: "FAMILY_FOUNDERS_SYNC_WINDOW_EXPIRED" }
  );
});

test("rejects founder confirmations that are future-dated or stale despite fresh evidence", () => {
  assert.throws(
    () => backend.createFamilyFoundation(createInput({
      founders: founders({ "char-5": { confirmedAt: new Date(now.getTime() + 1) } })
    })),
    { code: "FAMILY_FOUNDERS_SYNC_WINDOW_EXPIRED" }
  );
  assert.throws(
    () => backend.createFamilyFoundation(createInput({
      founders: founders({ "char-1": { confirmedAt: new Date(now.getTime() - 60_000) } })
    })),
    { code: "FAMILY_FOUNDERS_SYNC_WINDOW_EXPIRED" }
  );
});

function member(overrides = {}) {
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

function elder(overrides = {}) {
  return {
    familyId: "family-1",
    characterId: "char-1",
    state: "active",
    ...overrides
  };
}

function invite(overrides = {}) {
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

test("elders can create pending family invites only for nonmembers", () => {
  const decision = backend.createFamilyInvite({
    inviteId: "invite-1",
    familyId: "family-1",
    invitedByCharacterId: "char-1",
    invitedCharacterId: "char-2",
    inviterMember: member(),
    inviterElder: elder(),
    now
  });

  assert.equal(decision.state, "pending");
  assert.equal(decision.invitedCharacterId, "char-2");
  assert.throws(
    () => backend.createFamilyInvite({
      inviteId: "invite-2",
      familyId: "family-1",
      invitedByCharacterId: "char-2",
      invitedCharacterId: "char-3",
      inviterMember: member({ characterId: "char-2" }),
      inviterElder: null,
      now
    }),
    { code: "FAMILY_INVITER_NOT_ACTIVE_ELDER" }
  );
  assert.throws(
    () => backend.createFamilyInvite({
      inviteId: "invite-3",
      familyId: "family-1",
      invitedByCharacterId: "char-1",
      invitedCharacterId: "char-2",
      inviterMember: member(),
      inviterElder: elder(),
      invitedMember: member({ characterId: "char-2" }),
      now
    }),
    { code: "FAMILY_MEMBER_ALREADY_ACTIVE" }
  );
});

test("invite accept, reject and expiry preserve invited-character authority", () => {
  const accepted = backend.acceptFamilyInvite({ invite: invite(), actorCharacterId: "char-2", now });
  assert.equal(accepted.invite.state, "accepted");
  assert.equal(accepted.member.state, "active");
  assert.equal(accepted.member.characterId, "char-2");

  assert.equal(backend.rejectFamilyInvite({ invite: invite(), actorCharacterId: "char-2", now }).state, "rejected");
  assert.throws(() => backend.acceptFamilyInvite({ invite: invite(), actorCharacterId: "char-9", now }), { code: "FAMILY_INVITE_ACTOR_NOT_INVITED" });
  assert.throws(() => backend.acceptFamilyInvite({ invite: invite({ expiresAt: new Date(now.getTime() - 1) }), actorCharacterId: "char-2", now }), { code: "FAMILY_INVITE_NOT_PENDING" });
  assert.equal(backend.expireFamilyInvite({ invite: invite({ expiresAt: new Date(now.getTime() - 1) }), now }).state, "expired");
});

test("leave request lasts seven days, can be cancelled before completion, and completes only after countdown", () => {
  const requested = backend.requestFamilyLeave({ member: member(), now });
  assert.equal(requested.state, "leave_requested");
  assert.equal(requested.leaveAfter.toISOString(), new Date(now.getTime() + backend.familyLeaveDurationMs).toISOString());

  const cancelled = backend.cancelFamilyLeave({ member: requested, now: new Date(now.getTime() + 1000) });
  assert.equal(cancelled.state, "active");
  assert.equal(cancelled.leaveAfter, null);
  assert.throws(() => backend.completeFamilyLeave({ member: requested, now: new Date(now.getTime() + backend.familyLeaveDurationMs - 1) }), { code: "FAMILY_LEAVE_NOT_READY" });

  const completed = backend.completeFamilyLeave({ member: requested, now: new Date(now.getTime() + backend.familyLeaveDurationMs) });
  assert.equal(completed.state, "left");
});

test("active elders cannot start leave flow until council membership is removed", () => {
  assert.throws(
    () => backend.requestFamilyLeave({ member: member(), activeElder: elder(), now }),
    { code: "FAMILY_ACTIVE_ELDER_LEAVE_DENIED" }
  );
  assert.equal(
    backend.requestFamilyLeave({ member: member(), activeElder: elder({ state: "removed" }), now }).state,
    "leave_requested"
  );
});
