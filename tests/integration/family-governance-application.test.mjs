import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const now = new Date("2026-04-29T10:00:00.000Z");
const familyId = "family-1";
const elderIds = ["char-1", "char-2", "char-3", "char-4", "char-5"];

function members(ids = elderIds) {
  return ids.map((characterId) => ({ familyId, characterId, state: "active" }));
}

function elders(ids = elderIds, overrides = {}) {
  return ids.map((characterId) => ({ familyId, characterId, state: "active", ...overrides[characterId] }));
}

function createCommand(overrides = {}) {
  return {
    operation_id: "op-vote-create-1",
    voteId: "vote-1",
    familyId,
    actorCharacterId: "char-1",
    decisionType: "normal_decision",
    actorMember: members()[0],
    actorElder: elders()[0],
    familyMembers: members(),
    familyElders: elders(),
    now,
    ...overrides
  };
}

function castCommand(vote, actorCharacterId, choice = "yes", overrides = {}) {
  return {
    operation_id: `op-ballot-${actorCharacterId}`,
    actorCharacterId,
    actorMember: { familyId, characterId: actorCharacterId, state: "active" },
    actorElder: { familyId, characterId: actorCharacterId, state: "active" },
    vote,
    choice,
    now,
    ...overrides
  };
}

test("create vote command is idempotent and emits safe family.vote_created draft", () => {
  const store = backend.createInMemoryFamilyVoteIdempotencyStore();
  const first = backend.createFamilyVoteCommand({ ...createCommand(), idempotencyStore: store });
  const replay = backend.createFamilyVoteCommand({ ...createCommand({ familyElders: [] }), idempotencyStore: store });

  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(first.vote.state, "open");
  assert.equal(first.outboxEventDrafts[0].eventType, "family.vote_created");
  assert.equal(first.outboxEventDrafts[0].owningSlice, "family-governance");
  assert.equal(first.outboxEventDrafts[0].topicKey, "family:family-1");
  assert.deepEqual(Object.keys(first.outboxEventDrafts[0].payload).sort(), [
    "action_required",
    "family_id",
    "member_character_ids",
    "occurred_at",
    "revision",
    "state",
    "vote_id"
  ].sort());
  assert.equal(JSON.stringify(first.outboxEventDrafts[0].payload).includes("account_id"), false);
  assert.equal(JSON.stringify(first.outboxEventDrafts[0].payload).includes("verified_location"), false);
});

test("create vote command rejects operation_id reuse with different proposal intent", () => {
  const store = backend.createInMemoryFamilyVoteIdempotencyStore();
  backend.createFamilyVoteCommand({ ...createCommand(), idempotencyStore: store });

  assert.throws(
    () => backend.createFamilyVoteCommand({ ...createCommand({ decisionType: "remove_member", targetCharacterId: "char-9" }), idempotencyStore: store }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("cast ballot command is idempotent, resolves vote and emits safe event drafts", () => {
  const vote = backend.createFamilyVoteCommand(createCommand()).vote;
  const store = backend.createInMemoryFamilyVoteIdempotencyStore();
  const first = backend.castFamilyVoteBallotCommand({ ...castCommand(vote, "char-1"), idempotencyStore: store });
  const replay = backend.castFamilyVoteBallotCommand({ ...castCommand(vote, "char-1", "yes", { actorElder: null }), idempotencyStore: store });

  assert.equal(first.idempotency.replayed, false);
  assert.equal(replay.idempotency.replayed, true);
  assert.equal(first.outboxEventDrafts[0].eventType, "family.vote_cast");
  assert.equal(first.outboxEventDrafts[0].payload.member_character_ids[0], "char-1");

  let current = first.vote;
  for (const actor of ["char-2", "char-3"]) {
    current = backend.castFamilyVoteBallotCommand(castCommand(current, actor)).vote;
  }
  const approved = backend.castFamilyVoteBallotCommand(castCommand(current, "char-4"));
  assert.equal(approved.vote.state, "approved");
  assert.deepEqual(approved.outboxEventDrafts.map((draft) => draft.eventType), ["family.vote_cast", "family.vote_approved"]);
  assert.equal(JSON.stringify(approved.outboxEventDrafts).includes("telegram"), false);
});

test("ballot command rejects operation_id reuse with different ballot choice", () => {
  const vote = backend.createFamilyVoteCommand(createCommand()).vote;
  const store = backend.createInMemoryFamilyVoteIdempotencyStore();
  backend.castFamilyVoteBallotCommand({ ...castCommand(vote, "char-1", "yes"), idempotencyStore: store });

  assert.throws(
    () => backend.castFamilyVoteBallotCommand({ ...castCommand(vote, "char-1", "no"), idempotencyStore: store }),
    { code: "IDEMPOTENCY_MISMATCH" }
  );
});

test("blocked council proposal remains auditable without exposing private data", () => {
  const activeElders = elders().map((elder) => elder.characterId === "char-5" ? { ...elder, state: "removed" } : elder);
  const result = backend.createFamilyVoteCommand(createCommand({ familyElders: activeElders }));

  assert.equal(result.vote.state, "blocked");
  assert.equal(result.vote.blockedReason, "FAMILY_COUNCIL_INVALID");
  assert.equal(result.outboxEventDrafts[0].eventType, "family.vote_created");
  assert.equal(result.outboxEventDrafts[0].payload.state, "blocked");
  assert.equal(result.outboxEventDrafts[0].payload.action_required, false);
});

test("restore elder command rejects arbitrary non-elder target", () => {
  const activeElders = elders(elderIds, { "char-5": { state: "removed" } });

  assert.throws(
    () => backend.createFamilyVoteCommand(createCommand({ decisionType: "restore_elder", targetCharacterId: "char-9", familyElders: activeElders })),
    { code: "FAMILY_RESTORE_TARGET_NOT_REMOVED_ELDER" }
  );
});

test("restore elder command rejects already-active elder target", () => {
  const activeElders = elders(elderIds, { "char-5": { state: "removed" } });

  assert.throws(
    () => backend.createFamilyVoteCommand(createCommand({ decisionType: "restore_elder", targetCharacterId: "char-4", familyElders: activeElders })),
    { code: "FAMILY_RESTORE_TARGET_NOT_REMOVED_ELDER" }
  );
});
