import { createGladeMessageSentOutboxDraft, type GladeChatOutboxDraft } from "./glade-chat-events.js";
import {
  createGladeChatMessage,
  joinSenderForFirstMessage,
  type GladeChatLifecycleState,
  type GladeChatMessage,
  type GladeMediaMessageContract,
  type GladeMessageType
} from "../domain/glade-messaging.js";
import type { GladeParticipant } from "../domain/glade-visibility.js";

export const sendGladeMessageOperationType = "glade-chat.send-message";

export class GladeMessageCommandError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "GladeMessageCommandError";
  }
}

export interface GladeMessageAuthorizedActor {
  readonly characterId: string;
}

export interface SendGladeMessageRequest {
  readonly operation_id: string;
  readonly message_id: string;
  readonly message_type: GladeMessageType;
  readonly body?: string | null;
  readonly media?: Omit<GladeMediaMessageContract, "ttlMilliseconds"> | null;
}

export interface SendGladeMessageCommand {
  readonly actor: GladeMessageAuthorizedActor | null;
  readonly chatId: string;
  readonly participants: readonly GladeParticipant[];
  readonly state?: GladeChatLifecycleState;
  readonly request: SendGladeMessageRequest;
  readonly currentRevision?: bigint;
  readonly occurredAt: Date;
  readonly idempotencyStore?: GladeMessageIdempotencyStore;
}

export interface SendGladeMessageResult {
  readonly chatId: string;
  readonly state: "active";
  readonly message: GladeChatMessage;
  readonly participants: readonly GladeParticipant[];
  readonly senderJoined: boolean;
  readonly outboxEventDraft: GladeChatOutboxDraft;
  readonly revision: string;
  readonly idempotency: {
    readonly key: string;
    readonly operationType: string;
    readonly operationId: string;
    readonly requestHash: string;
    readonly replayed: boolean;
  };
}

export interface GladeMessageIdempotencyRecord {
  readonly key: string;
  readonly requestHash: string;
  readonly result: SendGladeMessageResult;
}

export interface GladeMessageIdempotencyStore {
  get(key: string): GladeMessageIdempotencyRecord | undefined;
  set(record: GladeMessageIdempotencyRecord): void;
}

export function sendGladeMessage(command: SendGladeMessageCommand): SendGladeMessageResult {
  if (!command.actor?.characterId) {
    throw new GladeMessageCommandError("GLADE_ACTOR_REQUIRED", "Authorized character actor is required.");
  }
  if (!command.request.operation_id) {
    throw new GladeMessageCommandError("OPERATION_ID_REQUIRED", "operation_id is required for glade message send.");
  }
  if (command.state === "ended") {
    throw new GladeMessageCommandError("GLADE_CHAT_ENDED", "Ended glade chat cannot accept messages.");
  }

  const operationKey = gladeMessageOperationKey(command.actor.characterId, command.request.operation_id);
  const requestHash = hashGladeMessageRequest(command.chatId, command.request);
  const stored = command.idempotencyStore?.get(operationKey);
  if (stored) {
    if (stored.requestHash !== requestHash) {
      throw new GladeMessageCommandError("IDEMPOTENCY_MISMATCH", "operation_id was already used with a different payload.");
    }
    return markReplayed(stored.result);
  }

  const joinResult = joinSenderForFirstMessage({
    senderCharacterId: command.actor.characterId,
    participants: command.participants
  });
  const message = createGladeChatMessage({
    chatId: command.chatId,
    messageId: command.request.message_id,
    authorCharacterId: command.actor.characterId,
    messageType: command.request.message_type,
    body: command.request.body,
    media: command.request.media ?? null,
    createdAt: command.occurredAt
  });
  const revision = ((command.currentRevision ?? 0n) + 1n).toString();
  const outboxEventDraft = createGladeMessageSentOutboxDraft({
    message,
    participantCharacterIds: joinResult.participants.map((participant) => participant.characterId),
    revision,
    occurredAt: command.occurredAt
  });
  const result: SendGladeMessageResult = {
    chatId: command.chatId,
    state: "active",
    message,
    participants: joinResult.participants,
    senderJoined: joinResult.joined,
    outboxEventDraft,
    revision,
    idempotency: {
      key: operationKey,
      operationType: sendGladeMessageOperationType,
      operationId: command.request.operation_id,
      requestHash,
      replayed: false
    }
  };

  command.idempotencyStore?.set({ key: operationKey, requestHash, result });
  return result;
}

export function createInMemoryGladeMessageIdempotencyStore(): GladeMessageIdempotencyStore {
  const records = new Map<string, GladeMessageIdempotencyRecord>();
  return {
    get: (key) => records.get(key),
    set: (record) => {
      records.set(record.key, record);
    }
  };
}

export function gladeMessageOperationKey(characterId: string, operationId: string): string {
  return `${characterId}:${sendGladeMessageOperationType}:${operationId}`;
}

function hashGladeMessageRequest(chatId: string, request: SendGladeMessageRequest): string {
  return JSON.stringify({ chatId, request });
}

function markReplayed(result: SendGladeMessageResult): SendGladeMessageResult {
  return {
    ...result,
    idempotency: {
      ...result.idempotency,
      replayed: true
    }
  };
}
