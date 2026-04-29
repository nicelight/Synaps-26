import {
  assertOutboxEventDraftMatchesContract,
  OutboxEventContractError,
  type EventPayloadContract,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../../../platform/outbox/index.js";
import type { FriendshipHandshakeDecision } from "../domain/friendship-handshake.js";

export const friendshipEventGroup = "friendship.*";
export const friendshipOwningSlice = "friendship";

const friendshipAllowedPayloadFields = [
  "request_id",
  "friendship_id",
  "involved_character_ids",
  "state",
  "action_required",
  "action_required_by_character_id",
  "revision",
  "occurred_at"
] as const;

const friendshipForbiddenPayloadFieldNames = [
  "verified_location",
  "verifiedLocation",
  "exact_coordinates",
  "exactCoordinates",
  "distance_meters",
  "distanceMeters",
  "location_proof",
  "locationProof",
  "anti_cheat_evidence",
  "antiCheatEvidence",
  "message_history",
  "messageHistory",
  "account_id",
  "telegram_id",
  "initData",
  "accessToken"
] as const;

export const friendshipRequestedPayloadContract: EventPayloadContract = {
  eventType: "friendship.requested",
  owningSlice: friendshipOwningSlice,
  eventGroup: friendshipEventGroup,
  allowedPayloadFields: friendshipAllowedPayloadFields,
  forbiddenPayloadFieldNames: friendshipForbiddenPayloadFieldNames,
  topicKeyPattern: /^character:[A-Za-z0-9_-]+:self$/
} as const;

export const friendshipEstablishedPayloadContract: EventPayloadContract = {
  ...friendshipRequestedPayloadContract,
  eventType: "friendship.established",
  topicKeyPattern: /^friendship:[A-Za-z0-9_-]+$/
} as const;

export type FriendshipOutboxDraft = OutboxEventDraft;

export function createFriendshipHandshakeOutboxDraft(input: {
  readonly decision: FriendshipHandshakeDecision;
  readonly revision: string;
  readonly occurredAt: Date;
}): FriendshipOutboxDraft {
  if (input.decision.friendshipEstablished) {
    return assertFriendshipOutboxDraft({
      eventType: "friendship.established",
      topicKey: friendshipTopicKey(input.decision.friendshipId ?? ""),
      payload: basePayload(input)
    }, friendshipEstablishedPayloadContract);
  }

  const actionRequiredByCharacterId = input.decision.actionRequiredByCharacterId;
  if (!actionRequiredByCharacterId) {
    throw new OutboxEventContractError("FRIENDSHIP_ACTION_RECIPIENT_REQUIRED", "Friendship request event requires an action recipient.");
  }
  return assertFriendshipOutboxDraft({
    eventType: "friendship.requested",
    topicKey: characterSelfTopicKey(actionRequiredByCharacterId),
    payload: basePayload(input)
  }, friendshipRequestedPayloadContract);
}

export function assertFriendshipPayload(input: {
  readonly eventType: "friendship.requested" | "friendship.established";
  readonly payload: OutboxEventPayload;
}): void {
  const contract = input.eventType === "friendship.established"
    ? friendshipEstablishedPayloadContract
    : friendshipRequestedPayloadContract;
  assertOutboxEventDraftMatchesContract({
    eventType: input.eventType,
    owningSlice: friendshipOwningSlice,
    eventGroup: friendshipEventGroup,
    topicKey: input.eventType === "friendship.established" ? friendshipTopicKey("contract-check") : characterSelfTopicKey("contract-check"),
    payload: input.payload,
    producerSource: "friendship.application"
  }, contract);
}

export function canReceiveFriendshipTopic(topicKey: string, context: {
  readonly subscriberCharacterId: string | null;
  readonly involvedCharacterIds: readonly string[];
  readonly friendshipIds: readonly string[];
}): boolean {
  if (!context.subscriberCharacterId) {
    return false;
  }
  const selfMatch = /^character:([A-Za-z0-9_-]+):self$/.exec(topicKey);
  if (selfMatch) {
    return selfMatch[1] === context.subscriberCharacterId && context.involvedCharacterIds.includes(context.subscriberCharacterId);
  }
  const friendshipMatch = /^friendship:([A-Za-z0-9_-]+)$/.exec(topicKey);
  if (!friendshipMatch) {
    return false;
  }
  return context.friendshipIds.includes(friendshipMatch[1]) && context.involvedCharacterIds.includes(context.subscriberCharacterId);
}

function basePayload(input: {
  readonly decision: FriendshipHandshakeDecision;
  readonly revision: string;
  readonly occurredAt: Date;
}): OutboxEventPayload {
  return {
    request_id: input.decision.request.requestId,
    friendship_id: input.decision.friendshipId,
    involved_character_ids: [input.decision.request.firstCharacterId, input.decision.request.secondCharacterId],
    state: input.decision.state,
    action_required: input.decision.actionRequiredByCharacterId !== null,
    action_required_by_character_id: input.decision.actionRequiredByCharacterId,
    revision: input.revision,
    occurred_at: input.occurredAt.toISOString()
  };
}

function assertFriendshipOutboxDraft(
  input: { readonly eventType: string; readonly topicKey: string; readonly payload: OutboxEventPayload },
  contract: EventPayloadContract
): FriendshipOutboxDraft {
  const draft = {
    eventType: input.eventType,
    owningSlice: friendshipOwningSlice,
    eventGroup: friendshipEventGroup,
    topicKey: input.topicKey,
    payload: input.payload,
    producerSource: "friendship.application"
  };
  assertOutboxEventDraftMatchesContract(draft, contract);
  return draft;
}

function characterSelfTopicKey(characterId: string): string {
  assertOpaqueTopicPart(characterId, "character id");
  return `character:${characterId}:self`;
}

function friendshipTopicKey(friendshipId: string): string {
  assertOpaqueTopicPart(friendshipId, "friendship id");
  return `friendship:${friendshipId}`;
}

function assertOpaqueTopicPart(value: string, label: string): void {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new OutboxEventContractError("FRIENDSHIP_TOPIC_ID_INVALID", `${label} must be opaque and URL-safe.`);
  }
}
