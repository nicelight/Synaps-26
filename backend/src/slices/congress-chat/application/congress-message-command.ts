import {
  assertCanAccessCongress,
  createCongressMessage,
  visibleCongressMessages,
  type CongressChatRecord,
  type CongressElderRecord,
  type CongressFamilyRecord,
  type CongressMemberRecord,
  type CongressMessageRecord,
  type CongressMessageType
} from "../domain/congress-chat.js";
import { createCongressMessageSentOutboxDraft, type CongressOutboxDraft } from "./congress-events.js";

export const sendCongressMessageOperationType = "congress-chat.send-message";

export interface SendCongressMessageRequest {
  readonly operation_id: string;
  readonly message_id: string;
  readonly message_type: CongressMessageType;
  readonly body: string;
}

export interface CongressAccessContext {
  readonly family: CongressFamilyRecord | null;
  readonly member: CongressMemberRecord | null;
  readonly elder: CongressElderRecord | null;
}

export interface SendCongressMessageCommand {
  readonly actorCharacterId: string | null;
  readonly access: CongressAccessContext;
  readonly chat: CongressChatRecord | null;
  readonly request: SendCongressMessageRequest;
  readonly currentRevision?: bigint;
  readonly occurredAt: Date;
  readonly idempotencyStore?: CongressMessageIdempotencyStore;
  readonly authorPublic?: {
    readonly nickname?: string | null;
  } | null;
}

export interface SendCongressMessageResult {
  readonly familyId: string;
  readonly chatId: string;
  readonly message: CongressMessageRecord;
  readonly outboxEventDraft: CongressOutboxDraft;
  readonly revision: string;
  readonly idempotency: {
    readonly key: string;
    readonly operationType: string;
    readonly operationId: string;
    readonly requestHash: string;
    readonly replayed: boolean;
  };
}

export interface CongressMessageIdempotencyRecord {
  readonly key: string;
  readonly requestHash: string;
  readonly result: SendCongressMessageResult;
}

export interface CongressMessageIdempotencyStore {
  get(key: string): CongressMessageIdempotencyRecord | undefined;
  set(record: CongressMessageIdempotencyRecord): void;
}

export class CongressMessageCommandError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "CongressMessageCommandError";
  }
}

export function sendCongressMessage(command: SendCongressMessageCommand): SendCongressMessageResult {
  assertValidCongressMessageRequest(command.request);
  if (!command.actorCharacterId) {
    throw new CongressMessageCommandError("FAMILY_MEMBERSHIP_REQUIRED", "Congress message send requires a family member actor.");
  }
  if (!command.chat) {
    throw new CongressMessageCommandError("CONGRESS_ACCESS_DENIED", "Congress chat is not available.");
  }

  const operationKey = congressMessageOperationKey(command.actorCharacterId, command.request.operation_id);
  const requestHash = hashCongressMessageRequest(command.request);
  const stored = command.idempotencyStore?.get(operationKey);
  if (stored) {
    if (stored.requestHash !== requestHash) {
      throw new CongressMessageCommandError("IDEMPOTENCY_MISMATCH", "operation_id was already used with a different payload.");
    }
    assertCurrentCongressAccess(command, { replay: true });
    return markReplayed(stored.result);
  }

  const family = assertCurrentCongressAccess(command, { replay: false });
  const message = createCongressMessage({
    chat: command.chat,
    family,
    member: command.access.member,
    elder: command.access.elder,
    actorCharacterId: command.actorCharacterId,
    messageId: command.request.message_id,
    messageType: command.request.message_type,
    body: command.request.body,
    createdAt: command.occurredAt
  });
  const revision = ((command.currentRevision ?? 0n) + 1n).toString();
  const outboxEventDraft = createCongressMessageSentOutboxDraft({
    message,
    authorPublic: command.authorPublic ?? null,
    revision,
    occurredAt: command.occurredAt
  });
  const result: SendCongressMessageResult = {
    familyId: message.familyId,
    chatId: message.chatId,
    message,
    outboxEventDraft,
    revision,
    idempotency: {
      key: operationKey,
      operationType: sendCongressMessageOperationType,
      operationId: command.request.operation_id,
      requestHash,
      replayed: false
    }
  };

  command.idempotencyStore?.set({ key: operationKey, requestHash, result });
  return result;
}

export function readCongressMessages(input: {
  readonly actorCharacterId: string | null;
  readonly access: CongressAccessContext;
  readonly messages: readonly CongressMessageRecord[];
}): readonly CongressMessageRecord[] {
  return visibleCongressMessages({
    family: input.access.family,
    member: input.access.member,
    elder: input.access.elder,
    actorCharacterId: input.actorCharacterId,
    messages: input.messages
  });
}

export function createInMemoryCongressMessageIdempotencyStore(): CongressMessageIdempotencyStore {
  const records = new Map<string, CongressMessageIdempotencyRecord>();
  return {
    get: (key) => records.get(key),
    set: (record) => {
      records.set(record.key, record);
    }
  };
}

export function congressMessageOperationKey(characterId: string, operationId: string): string {
  return `${characterId}:${sendCongressMessageOperationType}:${operationId}`;
}

function assertValidCongressMessageRequest(request: SendCongressMessageRequest): void {
  if (!request.operation_id) {
    throw new CongressMessageCommandError("OPERATION_ID_REQUIRED", "operation_id is required for congress message send.");
  }
  if (!request.message_id) {
    throw new CongressMessageCommandError("CONGRESS_MESSAGE_ID_REQUIRED", "message_id is required for congress message send.");
  }
}

function hashCongressMessageRequest(request: SendCongressMessageRequest): string {
  return JSON.stringify({ request });
}

function assertCurrentCongressAccess(command: SendCongressMessageCommand, options: { readonly replay: boolean }): CongressFamilyRecord {
  const family = command.access.family;
  if (!family) {
    if (options.replay) {
      throw new CongressMessageCommandError("CONGRESS_ACCESS_DENIED", "Congress idempotent replay requires current congress access.");
    }
    throw new CongressMessageCommandError("FAMILY_MEMBERSHIP_REQUIRED", "Congress message send requires a family.");
  }
  try {
    assertCanAccessCongress({
      family,
      member: command.access.member,
      elder: command.access.elder,
      actorCharacterId: command.actorCharacterId
    });
    if (command.chat?.familyId !== family.familyId) {
      throw new CongressMessageCommandError("CONGRESS_ACCESS_DENIED", "Congress chat does not belong to this family.");
    }
  } catch (error) {
    if (options.replay && error instanceof Error && "code" in error) {
      throw new CongressMessageCommandError("CONGRESS_ACCESS_DENIED", "Congress idempotent replay requires current congress access.");
    }
    throw error;
  }
  return family;
}

function markReplayed(result: SendCongressMessageResult): SendCongressMessageResult {
  return {
    ...result,
    idempotency: {
      ...result.idempotency,
      replayed: true
    }
  };
}
