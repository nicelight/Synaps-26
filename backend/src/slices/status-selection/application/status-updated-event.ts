import {
  assertOutboxEventDraftMatchesContract,
  OutboxEventContractError,
  type EventPayloadContract,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../../../platform/outbox/index.js";
import type { CharacterSocialStateResponse } from "./current-status-mutation.js";

export const characterStatusUpdatedEventType = "character.status_updated";
export const characterStatusUpdatedEventGroup = "character.*";
export const characterStatusUpdatedOwningSlice = "status-selection";

export const characterStatusUpdatedPayloadContract: EventPayloadContract = {
  eventType: characterStatusUpdatedEventType,
  owningSlice: characterStatusUpdatedOwningSlice,
  eventGroup: characterStatusUpdatedEventGroup,
  allowedPayloadFields: ["character_id", "status", "revision", "occurred_at"],
  forbiddenPayloadFieldNames: [
    "account_id",
    "telegram_id",
    "friend_count",
    "family_id",
    "verified_location",
    "exact_coordinates",
    "initData",
    "accessToken"
  ],
  topicKeyPattern: /^character:[A-Za-z0-9_-]+:(self|public)$/
} as const;

export type CharacterStatusUpdatedOutboxDraft = OutboxEventDraft;

export interface CreateCharacterStatusUpdatedOutboxDraftInput {
  readonly characterId: string;
  readonly status: CharacterSocialStateResponse["current_status"];
  readonly revision: string;
  readonly occurredAt: Date;
}

export interface CharacterStatusUpdatedTopicAuthorizationContext {
  readonly subscriberCharacterId: string | null;
  readonly visibleCharacterIds: readonly string[];
}

export function createCharacterStatusUpdatedOutboxDraft(
  input: CreateCharacterStatusUpdatedOutboxDraftInput
): CharacterStatusUpdatedOutboxDraft {
  const draft: CharacterStatusUpdatedOutboxDraft = {
    eventType: characterStatusUpdatedEventType,
    owningSlice: characterStatusUpdatedOwningSlice,
    eventGroup: characterStatusUpdatedEventGroup,
    topicKey: characterStatusUpdatedPublicTopicKey(input.characterId),
    payload: {
      character_id: input.characterId,
      status: input.status,
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    },
    producerSource: "status-selection.application"
  };

  assertOutboxEventDraftMatchesContract(draft, characterStatusUpdatedPayloadContract);
  return draft;
}

export function assertCharacterStatusUpdatedPayload(payload: OutboxEventPayload): void {
  assertOutboxEventDraftMatchesContract({
    eventType: characterStatusUpdatedEventType,
    owningSlice: characterStatusUpdatedOwningSlice,
    eventGroup: characterStatusUpdatedEventGroup,
    topicKey: characterStatusUpdatedPublicTopicKey("contract-check"),
    payload,
    producerSource: "status-selection.application"
  }, characterStatusUpdatedPayloadContract);
}

export function canReceiveCharacterStatusUpdatedTopic(
  topicKey: string,
  context: CharacterStatusUpdatedTopicAuthorizationContext
): boolean {
  if (!context.subscriberCharacterId || !characterStatusUpdatedPayloadContract.topicKeyPattern.test(topicKey)) {
    return false;
  }
  const { characterId, topicKind } = parseCharacterStatusTopicKey(topicKey);
  if (topicKind === "self") {
    return context.subscriberCharacterId === characterId;
  }
  return context.visibleCharacterIds.includes(characterId);
}

function characterStatusUpdatedPublicTopicKey(characterId: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(characterId)) {
    throw new OutboxEventContractError("CHARACTER_STATUS_TOPIC_ID_INVALID", "Character id must be opaque and URL-safe.");
  }
  return `character:${characterId}:public`;
}

function parseCharacterStatusTopicKey(topicKey: string): { readonly characterId: string; readonly topicKind: "self" | "public" } {
  const [, characterId, topicKind] = topicKey.split(":");
  return { characterId, topicKind: topicKind as "self" | "public" };
}
