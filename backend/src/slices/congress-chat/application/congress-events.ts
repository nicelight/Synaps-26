import {
  assertOutboxEventDraftMatchesContract,
  OutboxEventContractError,
  type EventPayloadContract,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../../../platform/outbox/index.js";
import type { CongressMessageRecord } from "../domain/congress-chat.js";

export const congressEventGroup = "congress.*";
export const congressOwningSlice = "congress-chat";

const congressAllowedPayloadFields = [
  "family_id",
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

const congressForbiddenPayloadFieldNames = [
  "account_id",
  "telegram_id",
  "verified_location",
  "verifiedLocation",
  "exact_coordinates",
  "exactCoordinates",
  "expired_media_url",
  "media_url",
  "mediaUrl",
  "initData",
  "accessToken",
  "private_chat_body",
  "privateChatBody"
] as const;

export const congressMessageSentPayloadContract: EventPayloadContract = {
  eventType: "congress.message_sent",
  owningSlice: congressOwningSlice,
  eventGroup: congressEventGroup,
  allowedPayloadFields: congressAllowedPayloadFields,
  forbiddenPayloadFieldNames: congressForbiddenPayloadFieldNames,
  topicKeyPattern: /^family:[A-Za-z0-9_-]+:congress$/
} as const;

export type CongressOutboxDraft = OutboxEventDraft;

export function createCongressMessageSentOutboxDraft(input: {
  readonly message: CongressMessageRecord;
  readonly authorPublic?: {
    readonly nickname?: string | null;
  } | null;
  readonly revision: string;
  readonly occurredAt: Date;
}): CongressOutboxDraft {
  const payload: OutboxEventPayload = {
    family_id: input.message.familyId,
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

  return assertCongressOutboxDraft({
    eventType: "congress.message_sent",
    topicKey: congressTopicKey(input.message.familyId),
    payload
  });
}

export function assertCongressMessageSentPayload(payload: OutboxEventPayload): void {
  assertOutboxEventDraftMatchesContract({
    eventType: "congress.message_sent",
    owningSlice: congressOwningSlice,
    eventGroup: congressEventGroup,
    topicKey: congressTopicKey("contract-check"),
    payload,
    producerSource: "congress-chat.application"
  }, congressMessageSentPayloadContract);
}

export function canReceiveCongressTopic(topicKey: string, context: {
  readonly subscriberCharacterId: string | null;
  readonly activeElderFamilyIds: readonly string[];
}): boolean {
  if (!context.subscriberCharacterId || !congressMessageSentPayloadContract.topicKeyPattern.test(topicKey)) {
    return false;
  }
  const familyId = topicKey.slice("family:".length, -":congress".length);
  return context.activeElderFamilyIds.includes(familyId);
}

function assertCongressOutboxDraft(input: {
  readonly eventType: string;
  readonly topicKey: string;
  readonly payload: OutboxEventPayload;
}): CongressOutboxDraft {
  const draft: CongressOutboxDraft = {
    eventType: input.eventType,
    owningSlice: congressOwningSlice,
    eventGroup: congressEventGroup,
    topicKey: input.topicKey,
    payload: input.payload,
    producerSource: "congress-chat.application"
  };
  assertOutboxEventDraftMatchesContract(draft, congressMessageSentPayloadContract);
  return draft;
}

function congressTopicKey(familyId: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(familyId)) {
    throw new OutboxEventContractError("CONGRESS_TOPIC_ID_INVALID", "Family id must be opaque and URL-safe.");
  }
  return `family:${familyId}:congress`;
}
