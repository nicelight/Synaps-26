import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const governance = await import(pathToFileURL(path.join(root, "dist/frontend/src/features/family-governance/index.js")).href);

test("family governance renders elder-only proposal state and threshold copy", () => {
  const state = governance.createFamilyGovernanceState({
    familyId: governance.safeMockFamilyGovernanceFamilyId,
    familyName: "Белые липы",
    currentCharacterId: governance.safeMockCurrentElderId,
    currentCharacterIsElder: true,
    activeElderCharacterIds: governance.safeMockFullCouncilIds,
    votes: [governance.safeMockOpenNormalVote],
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = governance.renderFamilyGovernanceHtml(state);

  assert.equal(state.screen, "family-governance");
  assert.equal(state.viewport.mobile, true);
  assert.equal(state.viewport.bottomActionSafeArea, true);
  assert.equal(state.council.valid, true);
  assert.equal(state.proposal.canProposeNormal, true);
  assert.equal(state.proposal.contract.requiresElder, true);
  assert.deepEqual(state.proposal.contract.requestFields, ["operation_id", "vote_id", "decision_type", "target_character_id"]);
  assert.match(html, /4\/5/);
  assert.match(html, /3\/5/);
  assert.match(html, /Обычное решение: нужно 4 из 5/);
  assert.match(html, /Исключение участника: нужно 3 из 5/);
  assert.match(html, /Исключение старейшины: нужно 4 из 5/);
  assert.match(governance.familyGovernanceCss, /100svh/);
  assert.match(governance.familyGovernanceCss, /env\(safe-area-inset-bottom/);
});

test("non-elder sees read-only vote and proposal controls", async () => {
  let called = false;
  const state = governance.createFamilyGovernanceState({
    familyId: governance.safeMockFamilyGovernanceFamilyId,
    familyName: "Белые липы",
    currentCharacterId: "00000000-0000-4000-8000-000000010999",
    currentCharacterIsElder: false,
    activeElderCharacterIds: governance.safeMockFullCouncilIds,
    votes: [governance.safeMockOpenNormalVote],
    viewportWidth: 390,
    viewportHeight: 740
  });
  const result = await governance.castFamilyGovernanceBallot({
    client: {
      castBallot: async () => {
        called = true;
        throw new Error("non-elder must not call client");
      }
    },
    operationId: "00000000-0000-4000-8000-000000010901",
    familyId: governance.safeMockFamilyGovernanceFamilyId,
    vote: governance.safeMockOpenNormalVote,
    currentCharacterId: "00000000-0000-4000-8000-000000010999",
    currentCharacterIsElder: false,
    choice: "yes"
  });

  assert.equal(state.proposal.canProposeNormal, false);
  assert.equal(state.votes[0].currentElderCanVote, false);
  assert.match(state.proposal.disabledReason, /Только старейшина/);
  assert.equal(result.ok, false);
  assert.equal(result.feedback.code, "FAMILY_BALLOT_ACTOR_NOT_ACTIVE_ELDER");
  assert.equal(called, false);
});

test("incomplete council blocks normal proposals and allows unanimous restore copy", () => {
  const state = governance.createFamilyGovernanceState({
    familyId: governance.safeMockFamilyGovernanceFamilyId,
    familyName: "Белые липы",
    currentCharacterId: governance.safeMockCurrentElderId,
    currentCharacterIsElder: true,
    activeElderCharacterIds: governance.safeMockIncompleteCouncilIds,
    removedElders: [governance.safeMockRemovedElder],
    votes: [governance.safeMockBlockedVote],
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = governance.renderFamilyGovernanceHtml(state);

  assert.equal(state.council.valid, false);
  assert.equal(state.council.blocked, true);
  assert.equal(state.proposal.canProposeNormal, false);
  assert.equal(state.proposal.canProposeRestore, true);
  assert.match(state.council.detail, /Совет неполный/);
  assert.match(html, /единогласно среди действующих старейшин/);
  assert.match(html, /data-blocked="true"/);
  assert.match(html, /заблокировано: неполный совет/);
});

test("cast ballot command uses injected client with operation_id only", async () => {
  const calls = [];
  const client = {
    castBallot: async (familyId, voteId, request) => {
      calls.push({ familyId, voteId, request });
      return {
        vote: { ...governance.safeMockOpenNormalVote, ballots: [...governance.safeMockOpenNormalVote.ballots, { elder_character_id: governance.safeMockCurrentElderId, choice: request.choice, cast_at: "2026-04-29T10:00:00.000Z" }] },
        idempotency: { operation_id: request.operation_id, replayed: false }
      };
    }
  };

  const result = await governance.castFamilyGovernanceBallot({
    client,
    operationId: "00000000-0000-4000-8000-000000010902",
    familyId: governance.safeMockFamilyGovernanceFamilyId,
    vote: governance.safeMockOpenNormalVote,
    currentCharacterId: governance.safeMockCurrentElderId,
    currentCharacterIsElder: true,
    choice: "yes"
  });

  assert.equal(result.ok, true);
  assert.deepEqual(calls, [{
    familyId: governance.safeMockFamilyGovernanceFamilyId,
    voteId: governance.safeMockOpenNormalVote.vote_id,
    request: { operation_id: "00000000-0000-4000-8000-000000010902", choice: "yes" }
  }]);
  const serialized = JSON.stringify(calls);
  assert.equal(serialized.includes("verified_location"), false);
  assert.equal(serialized.includes("initData"), false);
  assert.equal(serialized.includes("session"), false);
});

test("terminal vote states are visible and non-actionable", () => {
  const state = governance.createFamilyGovernanceState({
    familyId: governance.safeMockFamilyGovernanceFamilyId,
    familyName: "Белые липы",
    currentCharacterId: governance.safeMockCurrentElderId,
    currentCharacterIsElder: true,
    activeElderCharacterIds: governance.safeMockFullCouncilIds,
    votes: [governance.safeMockApprovedRemoveMemberVote, governance.safeMockRejectedRemoveElderVote, governance.safeMockBlockedVote],
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = governance.renderFamilyGovernanceHtml(state);

  assert.deepEqual(state.votes.map((vote) => vote.state), ["approved", "rejected", "blocked"]);
  assert.equal(state.votes.every((vote) => vote.terminal), true);
  assert.equal(state.votes.every((vote) => vote.currentElderCanVote === false), true);
  assert.match(html, /data-terminal="true"/);
  assert.match(html, /принято/);
  assert.match(html, /отклонено/);
  assert.match(html, /заблокировано/);
});

test("family governance UI does not expose private location auth or direct geolocation APIs", () => {
  const state = governance.createFamilyGovernanceState({
    familyId: governance.safeMockFamilyGovernanceFamilyId,
    familyName: "Белые липы",
    currentCharacterId: governance.safeMockCurrentElderId,
    currentCharacterIsElder: true,
    activeElderCharacterIds: governance.safeMockFullCouncilIds,
    votes: [governance.safeMockOpenNormalVote],
    viewportWidth: 390,
    viewportHeight: 740
  });
  const html = governance.renderFamilyGovernanceHtml(state);
  const serialized = JSON.stringify(state) + html + governance.familyGovernanceCss;

  assert.equal(serialized.includes("verified_location"), false);
  assert.equal(serialized.includes("location_proof"), false);
  assert.equal(serialized.includes("latitude"), false);
  assert.equal(serialized.includes("longitude"), false);
  assert.equal(serialized.includes("initData"), false);
  assert.equal(serialized.includes("access_token"), false);
  assert.equal(serialized.includes("localStorage"), false);
  assert.equal(serialized.includes("navigator.geolocation"), false);
});
