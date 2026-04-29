import { createFamilyFoundation, type EstablishedFriendshipEdge, type FamilyCreationDecision, type FamilyFounderInput, type FamilyType } from "../domain/family-creation.js";
import { createFamilyCreatedOutboxDraft, type FamilyOutboxDraft } from "./family-events.js";

export const createFamilyOperationType = "family.create";

export interface CreateFamilyCommand {
  readonly operation_id: string;
  readonly actorCharacterId: string;
  readonly familyId: string;
  readonly name: string;
  readonly tag: string;
  readonly type?: FamilyType | "gray";
  readonly founders: readonly FamilyFounderInput[];
  readonly establishedFriendships: readonly EstablishedFriendshipEdge[];
  readonly existingFamilyTags?: readonly string[];
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: CreateFamilyIdempotencyStore;
}

export interface CreateFamilyResult {
  readonly decision: FamilyCreationDecision;
  readonly outboxEventDraft: FamilyOutboxDraft;
  readonly revision: string;
  readonly idempotency: {
    readonly key: string;
    readonly operationType: string;
    readonly operationId: string;
    readonly requestHash: string;
    readonly replayed: boolean;
  };
}

export interface CreateFamilyIdempotencyRecord {
  readonly key: string;
  readonly requestHash: string;
  readonly result: CreateFamilyResult;
}

export interface CreateFamilyIdempotencyStore {
  get(key: string): CreateFamilyIdempotencyRecord | undefined;
  set(record: CreateFamilyIdempotencyRecord): void;
}

export class CreateFamilyCommandError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "CreateFamilyCommandError";
  }
}

export function createFamilyCommand(command: CreateFamilyCommand): CreateFamilyResult {
  if (!command.operation_id) {
    throw new CreateFamilyCommandError("OPERATION_ID_REQUIRED", "operation_id is required for family creation.");
  }
  if (!command.actorCharacterId) {
    throw new CreateFamilyCommandError("FAMILY_ACTOR_REQUIRED", "Actor character id is required for family creation.");
  }
  if (!command.founders.some((founder) => founder.characterId === command.actorCharacterId)) {
    throw new CreateFamilyCommandError("FAMILY_ACTOR_NOT_FOUNDER", "Family creation actor must be one of the founders.");
  }

  const operationKey = createFamilyOperationKey(command.actorCharacterId, command.operation_id);
  const requestHash = hashCreateFamilyRequest(command);
  const stored = command.idempotencyStore?.get(operationKey);
  if (stored) {
    if (stored.requestHash !== requestHash) {
      throw new CreateFamilyCommandError("IDEMPOTENCY_MISMATCH", "operation_id was already used with a different payload.");
    }
    return markReplayed(stored.result);
  }

  const decision = createFamilyFoundation({
    familyId: command.familyId,
    name: command.name,
    tag: command.tag,
    type: command.type,
    founders: command.founders,
    establishedFriendships: command.establishedFriendships,
    existingFamilyTags: command.existingFamilyTags,
    now: command.now
  });
  const revision = ((command.currentRevision ?? 0n) + 1n).toString();
  const outboxEventDraft = createFamilyCreatedOutboxDraft({ decision, revision, occurredAt: command.now });
  const result: CreateFamilyResult = {
    decision,
    outboxEventDraft,
    revision,
    idempotency: {
      key: operationKey,
      operationType: createFamilyOperationType,
      operationId: command.operation_id,
      requestHash,
      replayed: false
    }
  };

  command.idempotencyStore?.set({ key: operationKey, requestHash, result });
  return result;
}

export function createInMemoryCreateFamilyIdempotencyStore(): CreateFamilyIdempotencyStore {
  const records = new Map<string, CreateFamilyIdempotencyRecord>();
  return {
    get: (key) => records.get(key),
    set: (record) => {
      records.set(record.key, record);
    }
  };
}

export function createFamilyOperationKey(characterId: string, operationId: string): string {
  return `${characterId}:${createFamilyOperationType}:${operationId}`;
}

function hashCreateFamilyRequest(command: CreateFamilyCommand): string {
  return stableHash(JSON.stringify({
    familyId: command.familyId,
    actorCharacterId: command.actorCharacterId,
    name: command.name,
    tag: command.tag,
    type: command.type ?? "white",
    founderCharacterIds: command.founders.map((founder) => founder.characterId).sort()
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

function markReplayed(result: CreateFamilyResult): CreateFamilyResult {
  return {
    ...result,
    idempotency: {
      ...result.idempotency,
      replayed: true
    }
  };
}
