import type { FriendshipProgressDecision } from "../domain/friendship-progress.js";
import {
  confirmFriendshipHandshake,
  type FriendshipHandshakeDecision,
  type FriendshipHandshakeLocationEvidence,
  type FriendshipHandshakeRequestRecord
} from "../domain/friendship-handshake.js";
import { createFriendshipHandshakeOutboxDraft, type FriendshipOutboxDraft } from "./friendship-events.js";

export const confirmFriendshipHandshakeOperationType = "friendship.confirm";

export interface ConfirmFriendshipHandshakeCommand {
  readonly operation_id: string;
  readonly request_id: string;
  readonly actorCharacterId: string;
  readonly counterpartCharacterId: string;
  readonly progress: FriendshipProgressDecision;
  readonly existingRequest?: FriendshipHandshakeRequestRecord | null;
  readonly evidence: FriendshipHandshakeLocationEvidence;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly friendshipId?: string | null;
  readonly idempotencyStore?: FriendshipHandshakeIdempotencyStore;
}

export interface ConfirmFriendshipHandshakeResult {
  readonly decision: FriendshipHandshakeDecision;
  readonly outboxEventDraft: FriendshipOutboxDraft | null;
  readonly revision: string;
  readonly idempotency: {
    readonly key: string;
    readonly operationType: string;
    readonly operationId: string;
    readonly requestHash: string;
    readonly replayed: boolean;
  };
}

export interface FriendshipHandshakeIdempotencyRecord {
  readonly key: string;
  readonly requestHash: string;
  readonly result: ConfirmFriendshipHandshakeResult;
}

export interface FriendshipHandshakeIdempotencyStore {
  get(key: string): FriendshipHandshakeIdempotencyRecord | undefined;
  set(record: FriendshipHandshakeIdempotencyRecord): void;
}

export class FriendshipHandshakeCommandError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FriendshipHandshakeCommandError";
  }
}

export function confirmFriendshipHandshakeCommand(command: ConfirmFriendshipHandshakeCommand): ConfirmFriendshipHandshakeResult {
  if (!command.operation_id) {
    throw new FriendshipHandshakeCommandError("OPERATION_ID_REQUIRED", "operation_id is required for friendship confirmation.");
  }

  const operationKey = friendshipHandshakeOperationKey(command.actorCharacterId, command.operation_id);
  const requestHash = hashFriendshipHandshakeRequest(command);
  const stored = command.idempotencyStore?.get(operationKey);
  if (stored) {
    if (stored.requestHash !== requestHash) {
      throw new FriendshipHandshakeCommandError("IDEMPOTENCY_MISMATCH", "operation_id was already used with a different payload.");
    }
    return markReplayed(stored.result);
  }

  const decision = confirmFriendshipHandshake({
    requestId: command.request_id,
    actorCharacterId: command.actorCharacterId,
    counterpartCharacterId: command.counterpartCharacterId,
    progress: command.progress,
    existingRequest: command.existingRequest ?? null,
    evidence: command.evidence,
    now: command.now,
    friendshipId: command.friendshipId ?? null
  });
  const revision = ((command.currentRevision ?? 0n) + 1n).toString();
  const outboxEventDraft = createFriendshipHandshakeOutboxDraft({ decision, revision, occurredAt: command.now });
  const result: ConfirmFriendshipHandshakeResult = {
    decision,
    outboxEventDraft,
    revision,
    idempotency: {
      key: operationKey,
      operationType: confirmFriendshipHandshakeOperationType,
      operationId: command.operation_id,
      requestHash,
      replayed: false
    }
  };

  command.idempotencyStore?.set({ key: operationKey, requestHash, result });
  return result;
}

export function createInMemoryFriendshipHandshakeIdempotencyStore(): FriendshipHandshakeIdempotencyStore {
  const records = new Map<string, FriendshipHandshakeIdempotencyRecord>();
  return {
    get: (key) => records.get(key),
    set: (record) => {
      records.set(record.key, record);
    }
  };
}

export function friendshipHandshakeOperationKey(characterId: string, operationId: string): string {
  return `${characterId}:${confirmFriendshipHandshakeOperationType}:${operationId}`;
}

function hashFriendshipHandshakeRequest(command: ConfirmFriendshipHandshakeCommand): string {
  return stableHash(JSON.stringify({
    request_id: command.request_id,
    actorCharacterId: command.actorCharacterId,
    counterpartCharacterId: command.counterpartCharacterId,
    evidence: {
      evidenceKind: command.evidence.evidenceKind,
      locationState: command.evidence.locationState,
      canAuthorizeExactActions: command.evidence.canAuthorizeExactActions,
      point: command.evidence.point,
      capturedAt: command.evidence.capturedAt.toISOString(),
      accuracyMeters: command.evidence.accuracyMeters
    }
  }));
}

function stableHash(value: string): string {
  let hash = 2_166_136_261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0).toString(16);
}

function markReplayed(result: ConfirmFriendshipHandshakeResult): ConfirmFriendshipHandshakeResult {
  return {
    ...result,
    idempotency: {
      ...result.idempotency,
      replayed: true
    }
  };
}
