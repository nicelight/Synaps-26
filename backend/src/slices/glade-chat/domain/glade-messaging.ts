import { createGladeParticipant, type GladeParticipant } from "./glade-visibility.js";

export const gladeTextMessageMaxLength = 4096;
export const gladeMediaTtlMilliseconds = 5 * 60 * 1000;
export const gladeInactivePromptAfterMilliseconds = 5 * 60 * 1000;
export const gladeCloseAfterPromptMilliseconds = 60 * 1000;
export const gladePinLimitPerPlayer = 5;

export type GladeChatLifecycleState = "draft" | "active" | "close_prompt" | "ended";
export type GladeMessageType = "text" | "media";

export interface GladeChatMessage {
  readonly messageId: string;
  readonly chatId: string;
  readonly authorCharacterId: string;
  readonly messageType: GladeMessageType;
  readonly body: string | null;
  readonly media: GladeMediaMessageContract | null;
  readonly createdAt: Date;
  readonly expiresAt: Date | null;
}

export interface GladeMediaMessageContract {
  readonly mediaId: string;
  readonly mediaType: "image";
  readonly ttlMilliseconds: number;
}

export interface GladeChatLifecycleSnapshot {
  readonly state: GladeChatLifecycleState;
  readonly lastMessageAt: Date | null;
  readonly closePromptStartedAt?: Date | null;
}

export type GladeLifecycleTransition =
  | { readonly kind: "none"; readonly state: GladeChatLifecycleState }
  | { readonly kind: "close_prompt_started"; readonly state: "close_prompt"; readonly closePromptStartedAt: Date }
  | { readonly kind: "closed"; readonly state: "ended"; readonly closedAt: Date };

export class GladeMessagingDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "GladeMessagingDomainError";
  }
}

export function createGladeChatMessage(input: {
  readonly chatId: string;
  readonly messageId: string;
  readonly authorCharacterId: string;
  readonly messageType: GladeMessageType;
  readonly body?: string | null;
  readonly media?: Omit<GladeMediaMessageContract, "ttlMilliseconds"> | null;
  readonly createdAt: Date;
}): GladeChatMessage {
  assertOpaqueId(input.chatId, "GLADE_CHAT_ID_REQUIRED", "Glade chat id is required.");
  assertOpaqueId(input.messageId, "GLADE_MESSAGE_ID_REQUIRED", "Message id is required.");
  assertOpaqueId(input.authorCharacterId, "GLADE_AUTHOR_REQUIRED", "Message author character id is required.");
  assertValidDate(input.createdAt, "GLADE_MESSAGE_TIMESTAMP_INVALID", "Message timestamp must be valid.");

  if (input.messageType === "text") {
    const body = input.body ?? "";
    assertTextBody(body);
    return {
      messageId: input.messageId,
      chatId: input.chatId,
      authorCharacterId: input.authorCharacterId,
      messageType: "text",
      body,
      media: null,
      createdAt: input.createdAt,
      expiresAt: null
    };
  }

  if (input.messageType === "media") {
    if (!input.media) {
      throw new GladeMessagingDomainError("GLADE_MEDIA_REQUIRED", "Media metadata is required for media messages.");
    }
    assertOpaqueId(input.media.mediaId, "GLADE_MEDIA_ID_REQUIRED", "Media id is required.");
    return {
      messageId: input.messageId,
      chatId: input.chatId,
      authorCharacterId: input.authorCharacterId,
      messageType: "media",
      body: input.body ? assertTextBody(input.body) : null,
      media: {
        mediaId: input.media.mediaId,
        mediaType: input.media.mediaType,
        ttlMilliseconds: gladeMediaTtlMilliseconds
      },
      createdAt: input.createdAt,
      expiresAt: new Date(input.createdAt.getTime() + gladeMediaTtlMilliseconds)
    };
  }

  throw new GladeMessagingDomainError("GLADE_MESSAGE_TYPE_INVALID", "Message type is not supported.");
}

export function joinSenderForFirstMessage(input: {
  readonly senderCharacterId: string;
  readonly participants: readonly GladeParticipant[];
}): { readonly participants: readonly GladeParticipant[]; readonly joined: boolean } {
  assertOpaqueId(input.senderCharacterId, "GLADE_AUTHOR_REQUIRED", "Message author character id is required.");
  const existing = input.participants.find((participant) => participant.characterId === input.senderCharacterId);
  if (existing) {
    if (existing.state === "removed" && !existing.retainedAccess) {
      throw new GladeMessagingDomainError("GLADE_PARTICIPANT_REMOVED", "Removed participant cannot send messages.");
    }
    return { participants: input.participants, joined: false };
  }

  return {
    participants: [
      ...input.participants,
      createGladeParticipant({ characterId: input.senderCharacterId, joinedOrder: input.participants.length })
    ],
    joined: true
  };
}

export function evaluateGladeLifecycle(input: {
  readonly snapshot: GladeChatLifecycleSnapshot;
  readonly now: Date;
}): GladeLifecycleTransition {
  assertValidDate(input.now, "GLADE_LIFECYCLE_NOW_INVALID", "Lifecycle evaluation time must be valid.");
  const { snapshot } = input;
  if (snapshot.state === "ended" || snapshot.state === "draft") {
    return { kind: "none", state: snapshot.state };
  }
  if (snapshot.state === "close_prompt") {
    const promptStartedAt = snapshot.closePromptStartedAt;
    if (!promptStartedAt) {
      throw new GladeMessagingDomainError("GLADE_CLOSE_PROMPT_TIMESTAMP_REQUIRED", "Close prompt timestamp is required.");
    }
    assertValidDate(promptStartedAt, "GLADE_CLOSE_PROMPT_TIMESTAMP_INVALID", "Close prompt timestamp must be valid.");
    if (input.now.getTime() - promptStartedAt.getTime() >= gladeCloseAfterPromptMilliseconds) {
      return { kind: "closed", state: "ended", closedAt: input.now };
    }
    return { kind: "none", state: "close_prompt" };
  }

  if (!snapshot.lastMessageAt) {
    return { kind: "none", state: snapshot.state };
  }
  assertValidDate(snapshot.lastMessageAt, "GLADE_LAST_MESSAGE_TIMESTAMP_INVALID", "Last message timestamp must be valid.");
  if (input.now.getTime() - snapshot.lastMessageAt.getTime() >= gladeInactivePromptAfterMilliseconds) {
    return { kind: "close_prompt_started", state: "close_prompt", closePromptStartedAt: input.now };
  }
  return { kind: "none", state: snapshot.state };
}

export function keepGladeOpenFromClosePrompt(input: {
  readonly state: GladeChatLifecycleState;
  readonly respondedAt: Date;
}): GladeChatLifecycleSnapshot {
  assertValidDate(input.respondedAt, "GLADE_CLOSE_RESPONSE_TIMESTAMP_INVALID", "Close prompt response timestamp must be valid.");
  if (input.state !== "close_prompt") {
    throw new GladeMessagingDomainError("GLADE_CLOSE_PROMPT_NOT_ACTIVE", "Close prompt is not active.");
  }
  return {
    state: "active",
    lastMessageAt: input.respondedAt,
    closePromptStartedAt: null
  };
}

export function assertCanPinGladeMessage(input: {
  readonly characterId: string;
  readonly existingPinnedCountForCharacter: number;
}): void {
  assertOpaqueId(input.characterId, "GLADE_PIN_CHARACTER_REQUIRED", "Pinning character id is required.");
  if (!Number.isInteger(input.existingPinnedCountForCharacter) || input.existingPinnedCountForCharacter < 0) {
    throw new GladeMessagingDomainError("GLADE_PIN_COUNT_INVALID", "Pin count must be a non-negative integer.");
  }
  if (input.existingPinnedCountForCharacter >= gladePinLimitPerPlayer) {
    throw new GladeMessagingDomainError("GLADE_PIN_LIMIT_REACHED", "Pin limit per player is reached.");
  }
}

function assertTextBody(body: string): string {
  if (body.length === 0) {
    throw new GladeMessagingDomainError("GLADE_MESSAGE_EMPTY", "Message body is required.");
  }
  if (body.length > gladeTextMessageMaxLength) {
    throw new GladeMessagingDomainError("GLADE_MESSAGE_TOO_LONG", "Message body exceeds 4096 characters.");
  }
  return body;
}

function assertOpaqueId(value: string, code: string, message: string): void {
  if (!value) {
    throw new GladeMessagingDomainError(code, message);
  }
}

function assertValidDate(value: Date, code: string, message: string): void {
  if (!Number.isFinite(value.getTime())) {
    throw new GladeMessagingDomainError(code, message);
  }
}
