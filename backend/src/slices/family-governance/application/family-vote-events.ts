import {
  assertOutboxEventDraftMatchesContract,
  OutboxEventContractError,
  type EventPayloadContract,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../../../platform/outbox/index.js";
import type { FamilyBallotRecord, FamilyVoteRecord } from "../domain/family-vote.js";

export const familyGovernanceEventGroup = "family.*";
export const familyGovernanceOwningSlice = "family-governance";

const familyGovernanceAllowedPayloadFields = [
  "family_id",
  "vote_id",
  "member_character_ids",
  "state",
  "action_required",
  "revision",
  "occurred_at"
] as const;

const familyGovernanceForbiddenPayloadFieldNames = [
  "verified_location",
  "verifiedLocation",
  "exact_coordinates",
  "exactCoordinates",
  "founder_exact_location_proof",
  "founderExactLocationProof",
  "location_proof",
  "locationProof",
  "latitude",
  "longitude",
  "distance_meters",
  "distanceMeters",
  "account_id",
  "telegram_id",
  "initData",
  "accessToken",
  "hidden_admin_notes",
  "private_notes"
] as const;

export const familyVoteCreatedPayloadContract: EventPayloadContract = governanceContract("family.vote_created");
export const familyVoteCastPayloadContract: EventPayloadContract = governanceContract("family.vote_cast");
export const familyVoteApprovedPayloadContract: EventPayloadContract = governanceContract("family.vote_approved");
export const familyVoteRejectedPayloadContract: EventPayloadContract = governanceContract("family.vote_rejected");

export type FamilyGovernanceOutboxDraft = OutboxEventDraft;

export function createFamilyVoteCreatedOutboxDraft(input: {
  readonly vote: FamilyVoteRecord;
  readonly revision: string;
  readonly occurredAt: Date;
}): FamilyGovernanceOutboxDraft {
  return assertFamilyGovernanceOutboxDraft({
    eventType: "family.vote_created",
    topicKey: familyTopicKey(input.vote.familyId),
    payload: votePayload(input.vote, input.revision, input.occurredAt, [input.vote.proposedByCharacterId], input.vote.state === "open")
  }, familyVoteCreatedPayloadContract);
}

export function createFamilyVoteCastOutboxDraft(input: {
  readonly vote: FamilyVoteRecord;
  readonly ballot: FamilyBallotRecord;
  readonly revision: string;
  readonly occurredAt: Date;
}): FamilyGovernanceOutboxDraft {
  return assertFamilyGovernanceOutboxDraft({
    eventType: "family.vote_cast",
    topicKey: familyTopicKey(input.vote.familyId),
    payload: votePayload(input.vote, input.revision, input.occurredAt, [input.ballot.elderCharacterId], input.vote.state === "open")
  }, familyVoteCastPayloadContract);
}

export function createFamilyVoteResolvedOutboxDraft(input: {
  readonly vote: FamilyVoteRecord;
  readonly revision: string;
  readonly occurredAt: Date;
}): FamilyGovernanceOutboxDraft {
  const eventType = input.vote.state === "approved" ? "family.vote_approved" : "family.vote_rejected";
  return assertFamilyGovernanceOutboxDraft({
    eventType,
    topicKey: familyTopicKey(input.vote.familyId),
    payload: votePayload(input.vote, input.revision, input.occurredAt, [], false)
  }, eventType === "family.vote_approved" ? familyVoteApprovedPayloadContract : familyVoteRejectedPayloadContract);
}

export function assertFamilyGovernancePayload(input: {
  readonly eventType: "family.vote_created" | "family.vote_cast" | "family.vote_approved" | "family.vote_rejected";
  readonly payload: OutboxEventPayload;
}): void {
  const contract = familyGovernancePayloadContractByEventType(input.eventType);
  assertOutboxEventDraftMatchesContract({
    eventType: input.eventType,
    owningSlice: familyGovernanceOwningSlice,
    eventGroup: familyGovernanceEventGroup,
    topicKey: familyTopicKey("contract-check"),
    payload: input.payload,
    producerSource: "family-governance.application"
  }, contract);
}

export function canReceiveFamilyGovernanceTopic(topicKey: string, context: {
  readonly subscriberCharacterId: string | null;
  readonly familyIdsByActiveMembership: readonly string[];
}): boolean {
  if (!context.subscriberCharacterId) {
    return false;
  }
  const match = /^family:([A-Za-z0-9_-]+)$/.exec(topicKey);
  return Boolean(match && context.familyIdsByActiveMembership.includes(match[1]));
}

function votePayload(
  vote: FamilyVoteRecord,
  revision: string,
  occurredAt: Date,
  memberCharacterIds: readonly string[],
  actionRequired: boolean
): OutboxEventPayload {
  return {
    family_id: vote.familyId,
    vote_id: vote.voteId,
    member_character_ids: memberCharacterIds,
    state: vote.state,
    action_required: actionRequired,
    revision,
    occurred_at: occurredAt.toISOString()
  };
}

function assertFamilyGovernanceOutboxDraft(
  input: { readonly eventType: string; readonly topicKey: string; readonly payload: OutboxEventPayload },
  contract: EventPayloadContract
): FamilyGovernanceOutboxDraft {
  const draft = {
    eventType: input.eventType,
    owningSlice: familyGovernanceOwningSlice,
    eventGroup: familyGovernanceEventGroup,
    topicKey: input.topicKey,
    payload: input.payload,
    producerSource: "family-governance.application"
  };
  assertOutboxEventDraftMatchesContract(draft, contract);
  return draft;
}

function familyTopicKey(familyId: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(familyId)) {
    throw new OutboxEventContractError("FAMILY_GOVERNANCE_TOPIC_ID_INVALID", "family id must be opaque and URL-safe.");
  }
  return `family:${familyId}`;
}

function governanceContract(eventType: "family.vote_created" | "family.vote_cast" | "family.vote_approved" | "family.vote_rejected"): EventPayloadContract {
  return {
    eventType,
    owningSlice: familyGovernanceOwningSlice,
    eventGroup: familyGovernanceEventGroup,
    allowedPayloadFields: familyGovernanceAllowedPayloadFields,
    forbiddenPayloadFieldNames: familyGovernanceForbiddenPayloadFieldNames,
    topicKeyPattern: /^family:[A-Za-z0-9_-]+$/
  } as const;
}

function familyGovernancePayloadContractByEventType(eventType: "family.vote_created" | "family.vote_cast" | "family.vote_approved" | "family.vote_rejected"): EventPayloadContract {
  switch (eventType) {
    case "family.vote_created":
      return familyVoteCreatedPayloadContract;
    case "family.vote_cast":
      return familyVoteCastPayloadContract;
    case "family.vote_approved":
      return familyVoteApprovedPayloadContract;
    case "family.vote_rejected":
      return familyVoteRejectedPayloadContract;
  }
}
