import {
  assertOutboxEventDraftMatchesContract,
  OutboxEventContractError,
  type EventPayloadContract,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../../../platform/outbox/index.js";
import type { GladeChatMessage } from "../domain/glade-messaging.js";

export const gladeChatEventGroup = "glade_chat.*";
export const gladeChatOwningSlice = "glade-chat";

const gladeChatAllowedPayloadFields = [
  "chat_id",
  "participant_character_ids",
  "message_id",
  "author_character_id",
  "message_type",
  "body",
  "preview",
  "media",
  "state",
  "role_changes",
  "map_marker",
  "revision",
  "occurred_at"
] as const;

const gladeChatForbiddenPayloadFieldNames = [
  "account_id",
  "telegram_id",
  "expired_media_url",
  "media_url",
  "verified_location",
  "verifiedLocation",
  "exact_coordinates",
  "exactCoordinates",
  "private_chat_body",
  "privateChatBody",
  "initData",
  "accessToken"
] as const;

export const gladeChatMessageSentPayloadContract: EventPayloadContract = {
  eventType: "glade_chat.message_sent",
  owningSlice: gladeChatOwningSlice,
  eventGroup: gladeChatEventGroup,
  allowedPayloadFields: gladeChatAllowedPayloadFields,
  forbiddenPayloadFieldNames: gladeChatForbiddenPayloadFieldNames,
  topicKeyPattern: /^glade:[A-Za-z0-9_-]+$/
} as const;

export const gladeChatClosePromptStartedPayloadContract: EventPayloadContract = {
  ...gladeChatMessageSentPayloadContract,
  eventType: "glade_chat.close_prompt_started"
} as const;

export const gladeChatClosedPayloadContract: EventPayloadContract = {
  ...gladeChatMessageSentPayloadContract,
  eventType: "glade_chat.closed"
} as const;

export const gladeChatPinnedPayloadContract: EventPayloadContract = {
  ...gladeChatMessageSentPayloadContract,
  eventType: "glade_chat.pinned"
} as const;

export interface GladeChatTopicAuthorizationContext {
  readonly subscriberCharacterId: string | null;
  readonly participantCharacterIds: readonly string[];
  readonly visibleGladeChatIds: readonly string[];
}

export type GladeChatCaseTopicRole = "moderator" | "admin" | "super_admin";
export type GladeChatCaseTopicScope = "report_context" | "compliance_export" | "break_glass";

export interface GladeChatCaseTopicAuthorizationContext {
  readonly subscriberCharacterId: string | null;
  readonly actorRole: GladeChatCaseTopicRole;
  readonly caseId: string;
  readonly grantId: string;
  readonly grantedGladeChatIds: readonly string[];
  readonly scope: GladeChatCaseTopicScope;
  readonly grantExpiresAt: Date;
  readonly now: Date;
}

export const gladeChatCaseTopicPattern = /^admin:case:([A-Za-z0-9_-]+):grant:([A-Za-z0-9_-]+):role:(moderator|admin|super_admin):scope:(report_context|compliance_export|break_glass):expires:(\d+)$/;

export type GladeChatOutboxDraft = OutboxEventDraft;

export function createGladeMessageSentOutboxDraft(input: {
  readonly message: GladeChatMessage;
  readonly participantCharacterIds: readonly string[];
  readonly revision: string;
  readonly occurredAt: Date;
}): GladeChatOutboxDraft {
  const payload: OutboxEventPayload = {
    chat_id: input.message.chatId,
    participant_character_ids: input.participantCharacterIds,
    message_id: input.message.messageId,
    author_character_id: input.message.authorCharacterId,
    message_type: input.message.messageType,
    body: input.message.body,
    preview: input.message.body ? input.message.body.slice(0, 120) : null,
    media: input.message.media ? {
      media_id: input.message.media.mediaId,
      media_type: input.message.media.mediaType,
      expires_at: input.message.expiresAt?.toISOString() ?? null,
      ttl_milliseconds: input.message.media.ttlMilliseconds
    } : null,
    revision: input.revision,
    occurred_at: input.occurredAt.toISOString()
  };
  return assertGladeChatOutboxDraft({
    eventType: "glade_chat.message_sent",
    topicKey: gladeTopicKey(input.message.chatId),
    payload
  }, gladeChatMessageSentPayloadContract);
}

export function createGladeLifecycleOutboxDraft(input: {
  readonly eventType: "glade_chat.close_prompt_started" | "glade_chat.closed";
  readonly chatId: string;
  readonly state: "close_prompt" | "ended";
  readonly revision: string;
  readonly occurredAt: Date;
}): GladeChatOutboxDraft {
  const contract = input.eventType === "glade_chat.closed"
    ? gladeChatClosedPayloadContract
    : gladeChatClosePromptStartedPayloadContract;
  return assertGladeChatOutboxDraft({
    eventType: input.eventType,
    topicKey: gladeTopicKey(input.chatId),
    payload: {
      chat_id: input.chatId,
      state: input.state,
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, contract);
}

export function createGladePinnedOutboxDraft(input: {
  readonly chatId: string;
  readonly messageId: string;
  readonly authorCharacterId: string;
  readonly revision: string;
  readonly occurredAt: Date;
}): GladeChatOutboxDraft {
  return assertGladeChatOutboxDraft({
    eventType: "glade_chat.pinned",
    topicKey: gladeTopicKey(input.chatId),
    payload: {
      chat_id: input.chatId,
      message_id: input.messageId,
      author_character_id: input.authorCharacterId,
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, gladeChatPinnedPayloadContract);
}

export function assertGladeChatMessageSentPayload(payload: OutboxEventPayload): void {
  assertOutboxEventDraftMatchesContract({
    eventType: "glade_chat.message_sent",
    owningSlice: gladeChatOwningSlice,
    eventGroup: gladeChatEventGroup,
    topicKey: gladeTopicKey("contract-check"),
    payload,
    producerSource: "glade-chat.application"
  }, gladeChatMessageSentPayloadContract);
}

export function canReceiveGladeChatTopic(topicKey: string, context: GladeChatTopicAuthorizationContext): boolean {
  if (!context.subscriberCharacterId || !gladeChatMessageSentPayloadContract.topicKeyPattern.test(topicKey)) {
    return false;
  }
  const chatId = topicKey.slice("glade:".length);
  return context.participantCharacterIds.includes(context.subscriberCharacterId)
    || context.visibleGladeChatIds.includes(chatId);
}

export function gladeCaseTopicKey(input: {
  readonly caseId: string;
  readonly grantId: string;
  readonly actorRole: GladeChatCaseTopicRole;
  readonly scope: GladeChatCaseTopicScope;
  readonly grantExpiresAt: Date;
}): string {
  assertOpaqueTopicPart(input.caseId, "case id");
  assertOpaqueTopicPart(input.grantId, "grant id");
  if (!Number.isFinite(input.grantExpiresAt.getTime())) {
    throw new OutboxEventContractError("GLADE_CHAT_CASE_TOPIC_EXPIRY_INVALID", "Case topic expiry must be a valid timestamp.");
  }
  return `admin:case:${input.caseId}:grant:${input.grantId}:role:${input.actorRole}:scope:${input.scope}:expires:${input.grantExpiresAt.getTime()}`;
}

export function canReceiveGladeChatCaseTopic(
  topicKey: string,
  chatId: string,
  context: GladeChatCaseTopicAuthorizationContext
): boolean {
  if (!context.subscriberCharacterId || !/^[A-Za-z0-9_-]+$/.test(chatId)) {
    return false;
  }
  const match = gladeChatCaseTopicPattern.exec(topicKey);
  if (!match) {
    return false;
  }
  const [, topicCaseId, topicGrantId, topicRole, topicScope, topicExpiresAt] = match;
  const expiresAt = Number(topicExpiresAt);
  if (!Number.isSafeInteger(expiresAt)) {
    return false;
  }
  return topicCaseId === context.caseId
    && topicGrantId === context.grantId
    && topicRole === context.actorRole
    && topicScope === context.scope
    && expiresAt === context.grantExpiresAt.getTime()
    && expiresAt > context.now.getTime()
    && context.grantedGladeChatIds.includes(chatId)
    && isRoleAllowedForCaseScope(context.actorRole, context.scope);
}

function assertGladeChatOutboxDraft(
  input: { readonly eventType: string; readonly topicKey: string; readonly payload: OutboxEventPayload },
  contract: EventPayloadContract
): GladeChatOutboxDraft {
  const draft: GladeChatOutboxDraft = {
    eventType: input.eventType,
    owningSlice: gladeChatOwningSlice,
    eventGroup: gladeChatEventGroup,
    topicKey: input.topicKey,
    payload: input.payload,
    producerSource: "glade-chat.application"
  };
  assertOutboxEventDraftMatchesContract(draft, contract);
  return draft;
}

function gladeTopicKey(chatId: string): string {
  assertOpaqueTopicPart(chatId, "glade chat id");
  return `glade:${chatId}`;
}

function assertOpaqueTopicPart(value: string, label: string): void {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new OutboxEventContractError("GLADE_CHAT_TOPIC_ID_INVALID", `${label} must be opaque and URL-safe.`);
  }
}

function isRoleAllowedForCaseScope(role: GladeChatCaseTopicRole, scope: GladeChatCaseTopicScope): boolean {
  if (scope === "break_glass") {
    return role === "super_admin";
  }
  if (scope === "compliance_export") {
    return role === "admin" || role === "super_admin";
  }
  return role === "moderator" || role === "admin" || role === "super_admin";
}
