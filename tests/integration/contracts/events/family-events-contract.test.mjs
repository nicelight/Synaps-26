import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

test("family created payload follows EventPayloadSpec and excludes founder location proof", () => {
  const payload = {
    family_id: "family-1",
    family_name: "Founders Grove",
    family_tag: "GROVE",
    family_color: "white",
    member_character_ids: ["char-1", "char-2", "char-3", "char-4", "char-5"],
    state: "created",
    action_required: false,
    revision: "1",
    occurred_at: "2026-04-29T10:00:00.000Z"
  };

  assert.doesNotThrow(() => backend.assertFamilyPayload({ eventType: "family.created", payload }));
  assert.throws(
    () => backend.assertFamilyPayload({ eventType: "family.created", payload: { ...payload, verified_location: { latitude: 55, longitude: 37 } } }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );
  assert.throws(
    () => backend.assertFamilyPayload({ eventType: "family.created", payload: { ...payload, founder_exact_location_proof: { source: "gps" } } }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );
});

test("family topic authorization allows only active family members", () => {
  assert.equal(backend.canReceiveFamilyTopic("family:family-1", {
    subscriberCharacterId: "char-1",
    familyIdsByActiveMembership: ["family-1"]
  }), true);
  assert.equal(backend.canReceiveFamilyTopic("family:family-1", {
    subscriberCharacterId: "char-9",
    familyIdsByActiveMembership: []
  }), false);
  assert.equal(backend.canReceiveFamilyTopic("family:family-1", {
    subscriberCharacterId: null,
    familyIdsByActiveMembership: ["family-1"]
  }), false);
});

test("family invite and leave payloads follow EventPayloadSpec and self-topic authorization", () => {
  assert.doesNotThrow(() => backend.assertFamilyPayload({
    eventType: "family.invite_created",
    payload: {
      family_id: "family-1",
      invite_id: "invite-1",
      member_character_ids: ["char-2"],
      state: "pending",
      action_required: true,
      revision: "2",
      occurred_at: "2026-04-29T10:00:00.000Z"
    }
  }));
  assert.doesNotThrow(() => backend.assertFamilyPayload({
    eventType: "family.invite_rejected",
    payload: {
      family_id: "family-1",
      invite_id: "invite-1",
      member_character_ids: ["char-2"],
      state: "rejected",
      action_required: false,
      revision: "2",
      occurred_at: "2026-04-29T10:00:00.000Z"
    }
  }));
  assert.doesNotThrow(() => backend.assertFamilyPayload({
    eventType: "family.invite_expired",
    payload: {
      family_id: "family-1",
      invite_id: "invite-1",
      member_character_ids: ["char-2"],
      state: "expired",
      action_required: false,
      revision: "2",
      occurred_at: "2026-04-29T10:00:00.000Z"
    }
  }));
  assert.doesNotThrow(() => backend.assertFamilyPayload({
    eventType: "family.leave_requested",
    payload: {
      family_id: "family-1",
      member_character_ids: ["char-2"],
      state: "leave_requested",
      action_required: true,
      revision: "3",
      occurred_at: "2026-04-29T10:00:00.000Z"
    }
  }));
  assert.throws(
    () => backend.assertFamilyPayload({
      eventType: "family.invite_created",
      payload: {
        family_id: "family-1",
        invite_id: "invite-1",
        member_character_ids: ["char-2"],
        state: "pending",
        action_required: true,
        revision: "2",
        occurred_at: "2026-04-29T10:00:00.000Z",
        account_id: "acct-1"
      }
    }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );
  assert.equal(backend.canReceiveFamilyEventTopic("character:char-2:self", {
    subscriberCharacterId: "char-2",
    familyIdsByActiveMembership: []
  }), true);
  assert.equal(backend.canReceiveFamilyEventTopic("character:char-2:self", {
    subscriberCharacterId: "char-3",
    familyIdsByActiveMembership: []
  }), false);
});
