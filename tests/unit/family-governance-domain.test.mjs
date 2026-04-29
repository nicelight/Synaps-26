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

function voteInput(overrides = {}) {
  return {
    voteId: "vote-1",
    familyId,
    proposedByCharacterId: "char-1",
    decisionType: "normal_decision",
    proposerMember: members()[0],
    proposerElder: elders()[0],
    familyMembers: members(),
    familyElders: elders(),
    now,
    ...overrides
  };
}

function castSequence(vote, choices) {
  let current = vote;
  for (const [actorCharacterId, choice] of choices) {
    current = backend.castFamilyVoteBallot({
      vote: current,
      actorCharacterId,
      actorMember: { familyId, characterId: actorCharacterId, state: "active" },
      actorElder: { familyId, characterId: actorCharacterId, state: "active" },
      choice,
      now
    }).vote;
  }
  return current;
}

test("normal family decisions require four of five elders", () => {
  const vote = backend.createFamilyVote(voteInput());

  assert.equal(vote.state, "open");
  assert.equal(vote.threshold, 4);
  assert.equal(castSequence(vote, [["char-1", "yes"], ["char-2", "yes"], ["char-3", "yes"]]).state, "open");
  assert.equal(castSequence(vote, [["char-1", "yes"], ["char-2", "yes"], ["char-3", "yes"], ["char-4", "yes"]]).state, "approved");
  assert.equal(castSequence(vote, [["char-1", "no"], ["char-2", "no"]]).state, "rejected");
});

test("member removal requires three of five elders", () => {
  const vote = backend.createFamilyVote(voteInput({ decisionType: "remove_member", targetCharacterId: "char-9" }));

  assert.equal(vote.threshold, 3);
  assert.equal(castSequence(vote, [["char-1", "yes"], ["char-2", "yes"]]).state, "open");
  assert.equal(castSequence(vote, [["char-1", "yes"], ["char-2", "yes"], ["char-3", "yes"]]).state, "approved");
  assert.equal(castSequence(vote, [["char-1", "no"], ["char-2", "no"], ["char-3", "no"]]).state, "rejected");
});

test("elder removal requires four of five and cannot be proposed by target elder", () => {
  const vote = backend.createFamilyVote(voteInput({ decisionType: "remove_elder", targetCharacterId: "char-5" }));

  assert.equal(vote.threshold, 4);
  assert.equal(castSequence(vote, [["char-1", "yes"], ["char-2", "yes"], ["char-3", "yes"], ["char-4", "yes"]]).state, "approved");
  assert.throws(
    () => backend.createFamilyVote(voteInput({ decisionType: "remove_elder", targetCharacterId: "char-1" })),
    { code: "FAMILY_VOTE_SELF_ELDER_REMOVAL_DENIED" }
  );
});

test("invalid council blocks new non-restoration decisions", () => {
  const activeElders = elders(elderIds, { "char-5": { state: "removed" } });
  const vote = backend.createFamilyVote(voteInput({ familyElders: activeElders }));

  assert.equal(vote.state, "blocked");
  assert.equal(vote.blockedReason, "FAMILY_COUNCIL_INVALID");
  assert.equal(vote.eligibleElderCharacterIds.length, 4);
  assert.throws(
    () => backend.castFamilyVoteBallot({
      vote,
      actorCharacterId: "char-1",
      actorMember: members()[0],
      actorElder: elders()[0],
      choice: "yes",
      now
    }),
    { code: "FAMILY_VOTE_NOT_OPEN" }
  );
});

test("restore elder vote uses unanimous remaining active elders while council is incomplete", () => {
  const activeElders = elders(elderIds, { "char-5": { state: "removed" } });
  const vote = backend.createFamilyVote(voteInput({ decisionType: "restore_elder", targetCharacterId: "char-5", familyElders: activeElders }));

  assert.equal(vote.state, "open");
  assert.equal(vote.threshold, 4);
  assert.equal(castSequence(vote, [["char-1", "yes"], ["char-2", "yes"], ["char-3", "yes"]]).state, "open");
  assert.equal(castSequence(vote, [["char-1", "yes"], ["char-2", "yes"], ["char-3", "yes"], ["char-4", "yes"]]).state, "approved");
});

test("restore elder vote rejects arbitrary non-elder target", () => {
  const activeElders = elders(elderIds, { "char-5": { state: "removed" } });

  assert.throws(
    () => backend.createFamilyVote(voteInput({ decisionType: "restore_elder", targetCharacterId: "char-9", familyElders: activeElders })),
    { code: "FAMILY_RESTORE_TARGET_NOT_REMOVED_ELDER" }
  );
});

test("restore elder vote rejects already-active elder target", () => {
  const activeElders = elders(elderIds, { "char-5": { state: "removed" } });

  assert.throws(
    () => backend.createFamilyVote(voteInput({ decisionType: "restore_elder", targetCharacterId: "char-4", familyElders: activeElders })),
    { code: "FAMILY_RESTORE_TARGET_NOT_REMOVED_ELDER" }
  );
});

test("only active family elders can propose and vote", () => {
  assert.throws(
    () => backend.createFamilyVote(voteInput({ proposerMember: { familyId, characterId: "char-1", state: "left" } })),
    { code: "FAMILY_VOTE_PROPOSER_NOT_ACTIVE_MEMBER" }
  );
  assert.throws(
    () => backend.createFamilyVote(voteInput({ proposerElder: null })),
    { code: "FAMILY_VOTE_PROPOSER_NOT_ACTIVE_ELDER" }
  );

  const vote = backend.createFamilyVote(voteInput());
  assert.throws(
    () => backend.castFamilyVoteBallot({
      vote,
      actorCharacterId: "char-9",
      actorMember: { familyId, characterId: "char-9", state: "active" },
      actorElder: null,
      choice: "yes",
      now
    }),
    { code: "FAMILY_BALLOT_ACTOR_NOT_ACTIVE_ELDER" }
  );
  const afterFirstBallot = backend.castFamilyVoteBallot({
    vote,
    actorCharacterId: "char-1",
    actorMember: members()[0],
    actorElder: elders()[0],
    choice: "yes",
    now
  }).vote;
  assert.throws(
    () => backend.castFamilyVoteBallot({ vote: afterFirstBallot, actorCharacterId: "char-1", actorMember: members()[0], actorElder: elders()[0], choice: "yes", now }),
    { code: "FAMILY_BALLOT_ALREADY_CAST" }
  );
});
