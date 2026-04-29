export const familyCouncilSize = 5;

export type FamilyVoteDecisionType = "normal_decision" | "remove_member" | "remove_elder" | "restore_elder";
export type FamilyVoteState = "open" | "approved" | "rejected" | "blocked";
export type FamilyBallotChoice = "yes" | "no";
export type FamilyGovernanceMemberState = "active" | "leave_requested" | "left";
export type FamilyGovernanceElderState = "active" | "removed";

export interface FamilyGovernanceMemberRecord {
  readonly familyId: string;
  readonly characterId: string;
  readonly state: FamilyGovernanceMemberState;
}

export interface FamilyGovernanceElderRecord {
  readonly familyId: string;
  readonly characterId: string;
  readonly state: FamilyGovernanceElderState;
}

export interface FamilyVoteRecord {
  readonly voteId: string;
  readonly familyId: string;
  readonly proposedByCharacterId: string;
  readonly decisionType: FamilyVoteDecisionType;
  readonly targetCharacterId?: string | null;
  readonly state: FamilyVoteState;
  readonly threshold: number;
  readonly eligibleElderCharacterIds: readonly string[];
  readonly ballots: readonly FamilyBallotRecord[];
  readonly createdAt: Date;
  readonly resolvedAt?: Date | null;
  readonly blockedReason?: string | null;
}

export interface FamilyBallotRecord {
  readonly voteId: string;
  readonly familyId: string;
  readonly elderCharacterId: string;
  readonly choice: FamilyBallotChoice;
  readonly castAt: Date;
}

export interface FamilyVoteResolution {
  readonly vote: FamilyVoteRecord;
  readonly stateChanged: boolean;
}

export class FamilyVoteDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FamilyVoteDomainError";
  }
}

export function createFamilyVote(input: {
  readonly voteId: string;
  readonly familyId: string;
  readonly proposedByCharacterId: string;
  readonly decisionType: FamilyVoteDecisionType;
  readonly targetCharacterId?: string | null;
  readonly proposerMember: FamilyGovernanceMemberRecord | null;
  readonly proposerElder: FamilyGovernanceElderRecord | null;
  readonly familyMembers: readonly FamilyGovernanceMemberRecord[];
  readonly familyElders: readonly FamilyGovernanceElderRecord[];
  readonly now: Date;
}): FamilyVoteRecord {
  assertOpaqueId(input.voteId, "FAMILY_VOTE_ID_REQUIRED", "Family vote id is required.");
  assertOpaqueId(input.familyId, "FAMILY_ID_REQUIRED", "Family id is required.");
  assertOpaqueId(input.proposedByCharacterId, "FAMILY_VOTE_PROPOSER_REQUIRED", "Vote proposer character id is required.");
  assertValidDate(input.now, "FAMILY_VOTE_TIME_INVALID", "Family vote time must be valid.");
  assertActiveMember(input.proposerMember, input.familyId, input.proposedByCharacterId, "FAMILY_VOTE_PROPOSER_NOT_ACTIVE_MEMBER");
  assertActiveElder(input.proposerElder, input.familyId, input.proposedByCharacterId, "FAMILY_VOTE_PROPOSER_NOT_ACTIVE_ELDER");

  const activeElderIds = activeCouncilElderIds(input.familyId, input.familyElders, input.familyMembers);
  const threshold = thresholdFor(input.decisionType, activeElderIds.length);
  const targetCharacterId = input.targetCharacterId ?? null;
  if (input.decisionType === "remove_member" || input.decisionType === "remove_elder" || input.decisionType === "restore_elder") {
    assertOpaqueId(targetCharacterId ?? "", "FAMILY_VOTE_TARGET_REQUIRED", "Target character id is required for this family vote.");
  }
  if (input.decisionType === "remove_elder" && targetCharacterId === input.proposedByCharacterId) {
    throw new FamilyVoteDomainError("FAMILY_VOTE_SELF_ELDER_REMOVAL_DENIED", "An elder cannot propose removing themselves from the council.");
  }

  if (activeElderIds.length !== familyCouncilSize && input.decisionType !== "restore_elder") {
    return {
      voteId: input.voteId,
      familyId: input.familyId,
      proposedByCharacterId: input.proposedByCharacterId,
      decisionType: input.decisionType,
      targetCharacterId,
      state: "blocked",
      threshold,
      eligibleElderCharacterIds: activeElderIds,
      ballots: [],
      createdAt: new Date(input.now.getTime()),
      resolvedAt: new Date(input.now.getTime()),
      blockedReason: "FAMILY_COUNCIL_INVALID"
    };
  }
  if (input.decisionType === "restore_elder" && activeElderIds.length >= familyCouncilSize) {
    throw new FamilyVoteDomainError("FAMILY_COUNCIL_ALREADY_VALID", "Council already has five active elders.");
  }
  if (input.decisionType === "restore_elder" && activeElderIds.length === 0) {
    throw new FamilyVoteDomainError("FAMILY_COUNCIL_RESTORE_UNAVAILABLE", "At least one active elder is required to restore the council.");
  }
  if (input.decisionType === "restore_elder") {
    assertRemovedElderTarget(input.familyId, targetCharacterId, input.familyElders);
  }

  return {
    voteId: input.voteId,
    familyId: input.familyId,
    proposedByCharacterId: input.proposedByCharacterId,
    decisionType: input.decisionType,
    targetCharacterId,
    state: "open",
    threshold,
    eligibleElderCharacterIds: activeElderIds,
    ballots: [],
    createdAt: new Date(input.now.getTime()),
    resolvedAt: null,
    blockedReason: null
  };
}

export function castFamilyVoteBallot(input: {
  readonly vote: FamilyVoteRecord;
  readonly actorCharacterId: string;
  readonly actorMember: FamilyGovernanceMemberRecord | null;
  readonly actorElder: FamilyGovernanceElderRecord | null;
  readonly choice: FamilyBallotChoice;
  readonly now: Date;
}): FamilyVoteResolution {
  assertOpaqueId(input.actorCharacterId, "FAMILY_VOTE_ACTOR_REQUIRED", "Ballot actor character id is required.");
  assertValidDate(input.now, "FAMILY_BALLOT_TIME_INVALID", "Family ballot time must be valid.");
  assertActiveMember(input.actorMember, input.vote.familyId, input.actorCharacterId, "FAMILY_BALLOT_ACTOR_NOT_ACTIVE_MEMBER");
  assertActiveElder(input.actorElder, input.vote.familyId, input.actorCharacterId, "FAMILY_BALLOT_ACTOR_NOT_ACTIVE_ELDER");
  if (input.vote.state !== "open") {
    throw new FamilyVoteDomainError("FAMILY_VOTE_NOT_OPEN", "Ballots can only be cast for open family votes.");
  }
  if (!input.vote.eligibleElderCharacterIds.includes(input.actorCharacterId)) {
    throw new FamilyVoteDomainError("FAMILY_BALLOT_ACTOR_NOT_ELIGIBLE", "Only eligible council elders can vote on this family decision.");
  }
  if (input.vote.ballots.some((ballot) => ballot.elderCharacterId === input.actorCharacterId)) {
    throw new FamilyVoteDomainError("FAMILY_BALLOT_ALREADY_CAST", "This elder has already voted on the family decision.");
  }

  const ballots = [
    ...input.vote.ballots,
    {
      voteId: input.vote.voteId,
      familyId: input.vote.familyId,
      elderCharacterId: input.actorCharacterId,
      choice: input.choice,
      castAt: new Date(input.now.getTime())
    }
  ];
  const nextVote = resolveVote({ ...input.vote, ballots }, input.now);
  return { vote: nextVote, stateChanged: nextVote.state !== input.vote.state };
}

export function thresholdFor(decisionType: FamilyVoteDecisionType, activeElderCount = familyCouncilSize): number {
  switch (decisionType) {
    case "remove_member":
      return 3;
    case "normal_decision":
    case "remove_elder":
      return 4;
    case "restore_elder":
      return activeElderCount;
  }
}

function resolveVote(vote: FamilyVoteRecord, now: Date): FamilyVoteRecord {
  const yesCount = vote.ballots.filter((ballot) => ballot.choice === "yes").length;
  const noCount = vote.ballots.filter((ballot) => ballot.choice === "no").length;
  if (yesCount >= vote.threshold) {
    return { ...vote, state: "approved", resolvedAt: new Date(now.getTime()) };
  }
  if (noCount > vote.eligibleElderCharacterIds.length - vote.threshold) {
    return { ...vote, state: "rejected", resolvedAt: new Date(now.getTime()) };
  }
  return vote;
}

function activeCouncilElderIds(
  familyId: string,
  elders: readonly FamilyGovernanceElderRecord[],
  members: readonly FamilyGovernanceMemberRecord[]
): readonly string[] {
  const activeMemberIds = new Set(members.filter((member) => member.familyId === familyId && member.state === "active").map((member) => member.characterId));
  return [...new Set(elders
    .filter((elder) => elder.familyId === familyId && elder.state === "active" && activeMemberIds.has(elder.characterId))
    .map((elder) => elder.characterId))].sort();
}

function assertActiveMember(member: FamilyGovernanceMemberRecord | null | undefined, familyId: string, characterId: string, code: string): void {
  if (!member || member.familyId !== familyId || member.characterId !== characterId || member.state !== "active") {
    throw new FamilyVoteDomainError(code, "Character must be an active family member.");
  }
}

function assertActiveElder(elder: FamilyGovernanceElderRecord | null | undefined, familyId: string, characterId: string, code: string): void {
  if (!elder || elder.familyId !== familyId || elder.characterId !== characterId || elder.state !== "active") {
    throw new FamilyVoteDomainError(code, "Character must be an active family elder.");
  }
}

function assertRemovedElderTarget(familyId: string, characterId: string | null, elders: readonly FamilyGovernanceElderRecord[]): void {
  if (!characterId || !elders.some((elder) => elder.familyId === familyId && elder.characterId === characterId && elder.state === "removed")) {
    throw new FamilyVoteDomainError("FAMILY_RESTORE_TARGET_NOT_REMOVED_ELDER", "Restore target must be a removed elder of this family.");
  }
}

function assertOpaqueId(value: string, code: string, message: string): void {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new FamilyVoteDomainError(code, message);
  }
}

function assertValidDate(value: Date, code: string, message: string): void {
  if (!Number.isFinite(value.getTime())) {
    throw new FamilyVoteDomainError(code, message);
  }
}
