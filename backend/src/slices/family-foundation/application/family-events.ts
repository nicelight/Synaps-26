import {
  assertOutboxEventDraftMatchesContract,
  OutboxEventContractError,
  type EventPayloadContract,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../../../platform/outbox/index.js";
import type { FamilyCreationDecision } from "../domain/family-creation.js";
import type { FamilyInviteRecord, FamilyMemberRecord } from "../domain/family-membership.js";

export const familyEventGroup = "family.*";
export const familyOwningSlice = "family-foundation";

const familyAllowedPayloadFields = [
  "family_id",
  "family_name",
  "family_tag",
  "family_color",
  "invite_id",
  "member_character_ids",
  "state",
  "action_required",
  "revision",
  "occurred_at"
] as const;

const familyForbiddenPayloadFieldNames = [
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
  "accessToken"
] as const;

export const familyCreatedPayloadContract: EventPayloadContract = {
  eventType: "family.created",
  owningSlice: familyOwningSlice,
  eventGroup: familyEventGroup,
  allowedPayloadFields: familyAllowedPayloadFields,
  forbiddenPayloadFieldNames: familyForbiddenPayloadFieldNames,
  topicKeyPattern: /^family:[A-Za-z0-9_-]+$/
} as const;

export const familyInviteCreatedPayloadContract: EventPayloadContract = {
  eventType: "family.invite_created",
  owningSlice: familyOwningSlice,
  eventGroup: familyEventGroup,
  allowedPayloadFields: familyAllowedPayloadFields,
  forbiddenPayloadFieldNames: familyForbiddenPayloadFieldNames,
  topicKeyPattern: /^(family|character):[A-Za-z0-9_-]+(?::self)?$/
} as const;

export const familyInviteRejectedPayloadContract: EventPayloadContract = {
  eventType: "family.invite_rejected",
  owningSlice: familyOwningSlice,
  eventGroup: familyEventGroup,
  allowedPayloadFields: familyAllowedPayloadFields,
  forbiddenPayloadFieldNames: familyForbiddenPayloadFieldNames,
  topicKeyPattern: /^(family|character):[A-Za-z0-9_-]+(?::self)?$/
} as const;

export const familyInviteExpiredPayloadContract: EventPayloadContract = {
  eventType: "family.invite_expired",
  owningSlice: familyOwningSlice,
  eventGroup: familyEventGroup,
  allowedPayloadFields: familyAllowedPayloadFields,
  forbiddenPayloadFieldNames: familyForbiddenPayloadFieldNames,
  topicKeyPattern: /^(family|character):[A-Za-z0-9_-]+(?::self)?$/
} as const;

export const familyMemberJoinedPayloadContract: EventPayloadContract = {
  eventType: "family.member_joined",
  owningSlice: familyOwningSlice,
  eventGroup: familyEventGroup,
  allowedPayloadFields: familyAllowedPayloadFields,
  forbiddenPayloadFieldNames: familyForbiddenPayloadFieldNames,
  topicKeyPattern: /^(family|character):[A-Za-z0-9_-]+(?::self)?$/
} as const;

export const familyLeaveRequestedPayloadContract: EventPayloadContract = {
  eventType: "family.leave_requested",
  owningSlice: familyOwningSlice,
  eventGroup: familyEventGroup,
  allowedPayloadFields: familyAllowedPayloadFields,
  forbiddenPayloadFieldNames: familyForbiddenPayloadFieldNames,
  topicKeyPattern: /^family:[A-Za-z0-9_-]+$/
} as const;

export const familyMemberLeftPayloadContract: EventPayloadContract = {
  eventType: "family.member_left",
  owningSlice: familyOwningSlice,
  eventGroup: familyEventGroup,
  allowedPayloadFields: familyAllowedPayloadFields,
  forbiddenPayloadFieldNames: familyForbiddenPayloadFieldNames,
  topicKeyPattern: /^family:[A-Za-z0-9_-]+$/
} as const;

export type FamilyOutboxDraft = OutboxEventDraft;

export function createFamilyCreatedOutboxDraft(input: {
  readonly decision: FamilyCreationDecision;
  readonly revision: string;
  readonly occurredAt: Date;
}): FamilyOutboxDraft {
  return assertFamilyOutboxDraft({
    eventType: "family.created",
    topicKey: familyTopicKey(input.decision.familyId),
    payload: {
      family_id: input.decision.familyId,
      family_name: input.decision.name,
      family_tag: input.decision.tag,
      family_color: input.decision.color,
      member_character_ids: input.decision.memberCharacterIds,
      state: "created",
      action_required: false,
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, familyCreatedPayloadContract);
}

export function createFamilyInviteCreatedOutboxDraft(input: {
  readonly invite: FamilyInviteRecord;
  readonly revision: string;
  readonly occurredAt: Date;
}): FamilyOutboxDraft {
  return assertFamilyOutboxDraft({
    eventType: "family.invite_created",
    topicKey: characterSelfTopicKey(input.invite.invitedCharacterId),
    payload: {
      family_id: input.invite.familyId,
      invite_id: input.invite.inviteId,
      member_character_ids: [input.invite.invitedCharacterId],
      state: input.invite.state,
      action_required: input.invite.state === "pending",
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, familyInviteCreatedPayloadContract);
}

export function createFamilyInviteRejectedOutboxDraft(input: {
  readonly invite: FamilyInviteRecord;
  readonly revision: string;
  readonly occurredAt: Date;
}): FamilyOutboxDraft {
  return createFamilyInviteAnsweredOutboxDraft(input, "family.invite_rejected", familyInviteRejectedPayloadContract);
}

export function createFamilyInviteExpiredOutboxDraft(input: {
  readonly invite: FamilyInviteRecord;
  readonly revision: string;
  readonly occurredAt: Date;
}): FamilyOutboxDraft {
  return createFamilyInviteAnsweredOutboxDraft(input, "family.invite_expired", familyInviteExpiredPayloadContract);
}

export function createFamilyMemberJoinedOutboxDraft(input: {
  readonly member: FamilyMemberRecord;
  readonly revision: string;
  readonly occurredAt: Date;
}): FamilyOutboxDraft {
  return assertFamilyOutboxDraft({
    eventType: "family.member_joined",
    topicKey: familyTopicKey(input.member.familyId),
    payload: {
      family_id: input.member.familyId,
      member_character_ids: [input.member.characterId],
      state: "joined",
      action_required: false,
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, familyMemberJoinedPayloadContract);
}

export function createFamilyLeaveRequestedOutboxDraft(input: {
  readonly member: FamilyMemberRecord;
  readonly revision: string;
  readonly occurredAt: Date;
}): FamilyOutboxDraft {
  return assertFamilyOutboxDraft({
    eventType: "family.leave_requested",
    topicKey: familyTopicKey(input.member.familyId),
    payload: {
      family_id: input.member.familyId,
      member_character_ids: [input.member.characterId],
      state: input.member.state,
      action_required: input.member.state === "leave_requested",
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, familyLeaveRequestedPayloadContract);
}

export function createFamilyMemberLeftOutboxDraft(input: {
  readonly member: FamilyMemberRecord;
  readonly revision: string;
  readonly occurredAt: Date;
}): FamilyOutboxDraft {
  return assertFamilyOutboxDraft({
    eventType: "family.member_left",
    topicKey: familyTopicKey(input.member.familyId),
    payload: {
      family_id: input.member.familyId,
      member_character_ids: [input.member.characterId],
      state: "left",
      action_required: false,
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, familyMemberLeftPayloadContract);
}

export function assertFamilyPayload(input: {
  readonly eventType: "family.created" | "family.invite_created" | "family.invite_rejected" | "family.invite_expired" | "family.member_joined" | "family.leave_requested" | "family.member_left";
  readonly payload: OutboxEventPayload;
}): void {
  const contract = familyPayloadContractByEventType(input.eventType);
  assertOutboxEventDraftMatchesContract({
    eventType: input.eventType,
    owningSlice: familyOwningSlice,
    eventGroup: familyEventGroup,
    topicKey: contract.topicKeyPattern.test("family:contract-check") ? familyTopicKey("contract-check") : characterSelfTopicKey("contract-check"),
    payload: input.payload,
    producerSource: "family-foundation.application"
  }, contract);
}

export function canReceiveFamilyTopic(topicKey: string, context: {
  readonly subscriberCharacterId: string | null;
  readonly familyIdsByActiveMembership: readonly string[];
}): boolean {
  if (!context.subscriberCharacterId) {
    return false;
  }
  const match = /^family:([A-Za-z0-9_-]+)$/.exec(topicKey);
  return Boolean(match && context.familyIdsByActiveMembership.includes(match[1]));
}

export function canReceiveFamilyEventTopic(topicKey: string, context: {
  readonly subscriberCharacterId: string | null;
  readonly familyIdsByActiveMembership: readonly string[];
}): boolean {
  if (!context.subscriberCharacterId) {
    return false;
  }
  const selfMatch = /^character:([A-Za-z0-9_-]+):self$/.exec(topicKey);
  if (selfMatch) {
    return selfMatch[1] === context.subscriberCharacterId;
  }
  return canReceiveFamilyTopic(topicKey, context);
}

function assertFamilyOutboxDraft(
  input: { readonly eventType: string; readonly topicKey: string; readonly payload: OutboxEventPayload },
  contract: EventPayloadContract
): FamilyOutboxDraft {
  const draft = {
    eventType: input.eventType,
    owningSlice: familyOwningSlice,
    eventGroup: familyEventGroup,
    topicKey: input.topicKey,
    payload: input.payload,
    producerSource: "family-foundation.application"
  };
  assertOutboxEventDraftMatchesContract(draft, contract);
  return draft;
}

function familyTopicKey(familyId: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(familyId)) {
    throw new OutboxEventContractError("FAMILY_TOPIC_ID_INVALID", "family id must be opaque and URL-safe.");
  }
  return `family:${familyId}`;
}

function characterSelfTopicKey(characterId: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(characterId)) {
    throw new OutboxEventContractError("FAMILY_TOPIC_ID_INVALID", "character id must be opaque and URL-safe.");
  }
  return `character:${characterId}:self`;
}

function createFamilyInviteAnsweredOutboxDraft(
  input: { readonly invite: FamilyInviteRecord; readonly revision: string; readonly occurredAt: Date },
  eventType: "family.invite_rejected" | "family.invite_expired",
  contract: EventPayloadContract
): FamilyOutboxDraft {
  return assertFamilyOutboxDraft({
    eventType,
    topicKey: characterSelfTopicKey(input.invite.invitedCharacterId),
    payload: {
      family_id: input.invite.familyId,
      invite_id: input.invite.inviteId,
      member_character_ids: [input.invite.invitedCharacterId],
      state: input.invite.state,
      action_required: false,
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, contract);
}

function familyPayloadContractByEventType(eventType: "family.created" | "family.invite_created" | "family.invite_rejected" | "family.invite_expired" | "family.member_joined" | "family.leave_requested" | "family.member_left"): EventPayloadContract {
  switch (eventType) {
    case "family.created":
      return familyCreatedPayloadContract;
    case "family.invite_created":
      return familyInviteCreatedPayloadContract;
    case "family.invite_rejected":
      return familyInviteRejectedPayloadContract;
    case "family.invite_expired":
      return familyInviteExpiredPayloadContract;
    case "family.member_joined":
      return familyMemberJoinedPayloadContract;
    case "family.leave_requested":
      return familyLeaveRequestedPayloadContract;
    case "family.member_left":
      return familyMemberLeftPayloadContract;
  }
}
