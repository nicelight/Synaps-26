import {
  assertActiveStatusPresetSelection,
  mvpStatusPresets,
  mvpStatusTopics,
  StatusSelectionDomainError,
  type StatusPreset,
  type StatusTopic
} from "../domain/status-catalog.js";
import {
  canUseCustomStatus,
  createCustomCurrentStatus,
  createPresetCurrentStatus,
  type CharacterCurrentStatus,
  type StatusEligibilityInput
} from "../domain/status-mutation.js";
import {
  createCharacterStatusUpdatedOutboxDraft,
  type CharacterStatusUpdatedOutboxDraft
} from "./status-updated-event.js";

export const setCharacterStatusOperationType = "status-selection.set-current-status";

export type StatusMutationErrorCode =
  | "CHARACTER_ACTOR_REQUIRED"
  | "OPERATION_ID_REQUIRED"
  | "IDEMPOTENCY_MISMATCH";

export class StatusMutationApplicationError extends Error {
  readonly code: StatusMutationErrorCode;

  constructor(code: StatusMutationErrorCode, message: string) {
    super(message);
    this.name = "StatusMutationApplicationError";
    this.code = code;
  }
}

export interface AuthorizedStatusActor {
  readonly characterId: string;
  readonly accountId?: string;
}

export type SetCharacterStatusRequest =
  | {
      readonly operation_id: string;
      readonly status_type: "preset";
      readonly preset_id: string;
    }
  | {
      readonly operation_id: string;
      readonly status_type: "custom";
      readonly custom_text: string;
    };

export interface CharacterSocialStateResponse {
  readonly character_id: string;
  readonly current_status: {
    readonly type: "preset" | "custom";
    readonly topic_id: string | null;
    readonly preset_id: string | null;
    readonly text: string;
    readonly is_custom: boolean;
  };
  readonly custom_status_unlocked: boolean;
  readonly revision: string;
}

export interface SetCharacterStatusCommand {
  readonly actor: AuthorizedStatusActor | null;
  readonly request: SetCharacterStatusRequest;
  readonly eligibility: StatusEligibilityInput;
  readonly currentRevision?: bigint;
  readonly occurredAt: Date;
  readonly topics?: readonly StatusTopic[];
  readonly presets?: readonly StatusPreset[];
  readonly idempotencyStore?: StatusMutationIdempotencyStore;
}

export interface StatusMutationIdempotencyRecord {
  readonly key: string;
  readonly requestHash: string;
  readonly outcome: StatusMutationIdempotencyOutcome;
}

type StatusMutationIdempotencyOutcome =
  | {
      readonly kind: "success";
      readonly result: SetCharacterStatusResult;
    }
  | {
      readonly kind: "error";
      readonly error: StatusSelectionDomainError | StatusMutationApplicationError;
    };

export interface StatusMutationIdempotencyStore {
  get(key: string): StatusMutationIdempotencyRecord | undefined;
  set(record: StatusMutationIdempotencyRecord): void;
}

export interface SetCharacterStatusResult {
  readonly response: CharacterSocialStateResponse;
  readonly outboxEventDraft: CharacterStatusUpdatedOutboxDraft;
  readonly idempotency: {
    readonly key: string;
    readonly operationType: string;
    readonly operationId: string;
    readonly requestHash: string;
    readonly replayed: boolean;
  };
}

export function setCharacterCurrentStatus(command: SetCharacterStatusCommand): SetCharacterStatusResult {
  if (!command.actor?.characterId) {
    throw new StatusMutationApplicationError("CHARACTER_ACTOR_REQUIRED", "Authorized character actor is required.");
  }
  if (!command.request.operation_id) {
    throw new StatusMutationApplicationError("OPERATION_ID_REQUIRED", "operation_id is required for status mutation.");
  }

  const operationKey = statusMutationOperationKey(command.actor.characterId, command.request.operation_id);
  const requestHash = hashStatusMutationRequest(command.request);
  const stored = command.idempotencyStore?.get(operationKey);
  if (stored) {
    if (stored.requestHash !== requestHash) {
      throw new StatusMutationApplicationError("IDEMPOTENCY_MISMATCH", "operation_id was already used with a different payload.");
    }
    if (stored.outcome.kind === "error") {
      throw stored.outcome.error;
    }
    return markReplayed(stored.outcome.result);
  }

  let currentStatus: CharacterCurrentStatus;
  try {
    currentStatus = resolveCurrentStatus(command);
  } catch (error) {
    if (error instanceof StatusSelectionDomainError || error instanceof StatusMutationApplicationError) {
      command.idempotencyStore?.set({ key: operationKey, requestHash, outcome: { kind: "error", error } });
    }
    throw error;
  }
  const revision = ((command.currentRevision ?? 0n) + 1n).toString();
  const response = toCharacterSocialStateResponse(command.actor.characterId, currentStatus, command.eligibility, revision);
  const outboxEventDraft = createCharacterStatusUpdatedOutboxDraft({
    characterId: command.actor.characterId,
    status: response.current_status,
    revision,
    occurredAt: command.occurredAt
  });
  const result: SetCharacterStatusResult = {
    response,
    outboxEventDraft,
    idempotency: {
      key: operationKey,
      operationType: setCharacterStatusOperationType,
      operationId: command.request.operation_id,
      requestHash,
      replayed: false
    }
  };

  command.idempotencyStore?.set({ key: operationKey, requestHash, outcome: { kind: "success", result } });
  return result;
}

export function createInMemoryStatusMutationIdempotencyStore(): StatusMutationIdempotencyStore {
  const records = new Map<string, StatusMutationIdempotencyRecord>();
  return {
    get: (key) => records.get(key),
    set: (record) => {
      records.set(record.key, record);
    }
  };
}

export function statusMutationOperationKey(characterId: string, operationId: string): string {
  return `${characterId}:${setCharacterStatusOperationType}:${operationId}`;
}

function resolveCurrentStatus(command: SetCharacterStatusCommand): CharacterCurrentStatus {
  if (command.request.status_type === "preset") {
    const selected = assertActiveStatusPresetSelection(
      command.request.preset_id,
      command.topics ?? mvpStatusTopics,
      command.presets ?? mvpStatusPresets
    );
    return createPresetCurrentStatus({ kind: "preset", preset: selected });
  }
  if (command.request.status_type === "custom") {
    return createCustomCurrentStatus(command.request.custom_text, command.eligibility);
  }
  throw new StatusSelectionDomainError("STATUS_REQUIRED", "Status selection is required.");
}

function toCharacterSocialStateResponse(
  characterId: string,
  currentStatus: CharacterCurrentStatus,
  eligibility: StatusEligibilityInput,
  revision: string
): CharacterSocialStateResponse {
  return {
    character_id: characterId,
    current_status: {
      type: currentStatus.type,
      topic_id: currentStatus.topicId,
      preset_id: currentStatus.presetId,
      text: currentStatus.text,
      is_custom: currentStatus.isCustom
    },
    custom_status_unlocked: canUseCustomStatus(eligibility),
    revision
  };
}

function hashStatusMutationRequest(request: SetCharacterStatusRequest): string {
  const stablePayload = JSON.stringify({
    request
  });
  return stablePayload;
}

function markReplayed(result: SetCharacterStatusResult): SetCharacterStatusResult {
  return {
    ...result,
    idempotency: {
      ...result.idempotency,
      replayed: true
    }
  };
}
