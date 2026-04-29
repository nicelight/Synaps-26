import {
  assertOutboxEventDraftMatchesContract,
  OutboxEventContractError,
  type EventPayloadContract,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../../../platform/outbox/index.js";
import type { DistrictChatMessage } from "./district-message-command.js";

export const districtChatEventGroup = "district_chat.*";
export const districtChatOwningSlice = "district-chat";

const districtChatAllowedPayloadFields = [
  "district_id",
  "chat_id",
  "message_id",
  "message_type",
  "body",
  "preview",
  "author_character_id",
  "author_public",
  "revision",
  "occurred_at"
] as const;

const districtChatForbiddenPayloadFieldNames = [
  "account_id",
  "telegram_id",
  "verified_location",
  "verifiedLocation",
  "exact_coordinates",
  "exactCoordinates",
  "location_proof",
  "locationProof",
  "anti_cheat_evidence",
  "antiCheatEvidence",
  "initData",
  "accessToken"
] as const;

export const districtChatMessageSentPayloadContract: EventPayloadContract = {
  eventType: "district_chat.message_sent",
  owningSlice: districtChatOwningSlice,
  eventGroup: districtChatEventGroup,
  allowedPayloadFields: districtChatAllowedPayloadFields,
  forbiddenPayloadFieldNames: districtChatForbiddenPayloadFieldNames,
  topicKeyPattern: /^district:[A-Za-z0-9_-]+$/
} as const;

export type DistrictChatOutboxDraft = OutboxEventDraft;

export function createDistrictMessageSentOutboxDraft(input: {
  readonly message: DistrictChatMessage;
  readonly authorPublic?: {
    readonly nickname?: string | null;
  } | null;
  readonly revision: string;
  readonly occurredAt: Date;
}): DistrictChatOutboxDraft {
  const payload: OutboxEventPayload = {
    district_id: input.message.districtId,
    chat_id: input.message.chatId,
    message_id: input.message.messageId,
    message_type: input.message.messageType,
    body: input.message.body,
    preview: input.message.body.slice(0, 120),
    author_character_id: input.message.authorCharacterId,
    author_public: input.authorPublic ? { nickname: input.authorPublic.nickname ?? null } : null,
    revision: input.revision,
    occurred_at: input.occurredAt.toISOString()
  };

  return assertDistrictChatOutboxDraft({
    eventType: "district_chat.message_sent",
    topicKey: districtTopicKey(input.message.districtId),
    payload
  });
}

export function assertDistrictChatMessageSentPayload(payload: OutboxEventPayload): void {
  assertOutboxEventDraftMatchesContract({
    eventType: "district_chat.message_sent",
    owningSlice: districtChatOwningSlice,
    eventGroup: districtChatEventGroup,
    topicKey: districtTopicKey("contract-check"),
    payload,
    producerSource: "district-chat.application"
  }, districtChatMessageSentPayloadContract);
}

export function canReceiveDistrictChatTopic(topicKey: string, context: {
  readonly subscriberCharacterId: string | null;
  readonly readableDistrictIds: readonly string[];
}): boolean {
  if (!context.subscriberCharacterId || !districtChatMessageSentPayloadContract.topicKeyPattern.test(topicKey)) {
    return false;
  }
  const districtId = topicKey.slice("district:".length);
  return context.readableDistrictIds.includes(districtId);
}

function assertDistrictChatOutboxDraft(input: {
  readonly eventType: string;
  readonly topicKey: string;
  readonly payload: OutboxEventPayload;
}): DistrictChatOutboxDraft {
  const draft: DistrictChatOutboxDraft = {
    eventType: input.eventType,
    owningSlice: districtChatOwningSlice,
    eventGroup: districtChatEventGroup,
    topicKey: input.topicKey,
    payload: input.payload,
    producerSource: "district-chat.application"
  };
  assertOutboxEventDraftMatchesContract(draft, districtChatMessageSentPayloadContract);
  return draft;
}

function districtTopicKey(districtId: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(districtId)) {
    throw new OutboxEventContractError("DISTRICT_CHAT_TOPIC_ID_INVALID", "District id must be opaque and URL-safe.");
  }
  return `district:${districtId}`;
}
