import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const payload = {
  family_id: "family-1",
  vote_id: "vote-1",
  member_character_ids: ["char-1"],
  state: "open",
  action_required: true,
  revision: "1",
  occurred_at: "2026-04-29T10:00:00.000Z"
};

test("family governance vote payloads follow family EventPayloadSpec", () => {
  assert.doesNotThrow(() => backend.assertFamilyGovernancePayload({ eventType: "family.vote_created", payload }));
  assert.doesNotThrow(() => backend.assertFamilyGovernancePayload({ eventType: "family.vote_cast", payload }));
  assert.doesNotThrow(() => backend.assertFamilyGovernancePayload({ eventType: "family.vote_approved", payload: { ...payload, state: "approved", action_required: false } }));
  assert.doesNotThrow(() => backend.assertFamilyGovernancePayload({ eventType: "family.vote_rejected", payload: { ...payload, state: "rejected", action_required: false } }));
});

test("family governance events reject forbidden or non-allowlisted payload fields", () => {
  assert.throws(
    () => backend.assertFamilyGovernancePayload({ eventType: "family.vote_created", payload: { ...payload, account_id: "acct-1" } }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );
  assert.throws(
    () => backend.assertFamilyGovernancePayload({ eventType: "family.vote_cast", payload: { ...payload, verified_location: { latitude: 55, longitude: 37 } } }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );
  assert.throws(
    () => backend.assertFamilyGovernancePayload({ eventType: "family.vote_approved", payload: { ...payload, hidden_admin_notes: "private" } }),
    { code: "OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED" }
  );
});

test("family governance topic authorization allows active family members only", () => {
  assert.equal(backend.canReceiveFamilyGovernanceTopic("family:family-1", {
    subscriberCharacterId: "char-1",
    familyIdsByActiveMembership: ["family-1"]
  }), true);
  assert.equal(backend.canReceiveFamilyGovernanceTopic("family:family-1", {
    subscriberCharacterId: "char-9",
    familyIdsByActiveMembership: []
  }), false);
  assert.equal(backend.canReceiveFamilyGovernanceTopic("family:family-1", {
    subscriberCharacterId: null,
    familyIdsByActiveMembership: ["family-1"]
  }), false);
});
