import {
  createInitialCharacterProfile,
  type AccountRecord,
  type CharacterGender,
  type CharacterRecord,
  type CharacterSkillStateRecord,
  OnboardingDomainError
} from "../domain/onboarding.js";

export interface CreateAccountCharacterCommand {
  readonly operationId?: string;
  readonly operation_id?: string;
  readonly accountId: string;
  readonly characterId: string;
  readonly telegramUserId: string;
  readonly telegramUsername?: string | null;
  readonly nickname?: string | null;
  readonly gender: CharacterGender;
  readonly uploadedAvatarUrl?: string | null;
  readonly geoConsentGranted: boolean;
  readonly startingStatusRef?: string | null;
  readonly actorCanSetSystemGender?: boolean;
  readonly now: Date;
}

export interface OperationLogDraft {
  readonly actorId: string;
  readonly operationType: "account_character_onboarding.create";
  readonly operationId: string;
  readonly requestHash: string;
  readonly resultRef: string;
  readonly status: "succeeded";
}

export interface OutboxEventDraft {
  readonly eventType: "character.created";
  readonly aggregateType: "character";
  readonly aggregateId: string;
  readonly payload: {
    readonly character_id: string;
    readonly nickname: string;
    readonly avatar_url: string;
    readonly revision: number;
    readonly occurred_at: string;
  };
}

export interface CreateAccountCharacterResult {
  readonly account: AccountRecord;
  readonly character: CharacterRecord;
  readonly skillState: CharacterSkillStateRecord;
  readonly operationLog: OperationLogDraft;
  readonly outboxEvent: OutboxEventDraft;
}

export interface CreateAccountCharacterIdempotencyStore {
  get(key: string): CreateAccountCharacterIdempotencyEntry | undefined;
  set(key: string, entry: CreateAccountCharacterIdempotencyEntry): void;
}

export interface CreateAccountCharacterIdempotencyEntry {
  readonly requestHash: string;
  readonly result: CreateAccountCharacterResult;
}

const defaultIdempotencyStore = createInMemoryAccountCharacterIdempotencyStore();

export function createInMemoryAccountCharacterIdempotencyStore(): CreateAccountCharacterIdempotencyStore {
  const entries = new Map<string, CreateAccountCharacterIdempotencyEntry>();
  return {
    get: (key) => entries.get(key),
    set: (key, entry) => {
      entries.set(key, entry);
    }
  };
}

export function createAccountCharacterOnboarding(
  command: CreateAccountCharacterCommand,
  idempotencyStore: CreateAccountCharacterIdempotencyStore = defaultIdempotencyStore
): CreateAccountCharacterResult {
  const operationId = (command.operationId ?? command.operation_id ?? "").trim();
  if (!operationId) {
    throw new OnboardingDomainError("OPERATION_ID_REQUIRED", "operation_id is required for onboarding creation.");
  }
  const idempotencyKey = stableIdempotencyKey(command.accountId, operationId);
  const requestHash = createIntentRequestHash(command);
  const existing = idempotencyStore.get(idempotencyKey);
  if (existing) {
    if (existing.requestHash !== requestHash) {
      throw new OnboardingDomainError(
        "IDEMPOTENCY_MISMATCH",
        "operation_id was already used with a different onboarding creation payload."
      );
    }
    return existing.result;
  }

  const createdAt = new Date(command.now.getTime());
  const account: AccountRecord = {
    id: command.accountId,
    telegramUserId: command.telegramUserId,
    createdAt
  };
  const { character, skillState } = createInitialCharacterProfile(command);

  const result: CreateAccountCharacterResult = {
    account,
    character,
    skillState,
    operationLog: {
      actorId: account.id,
      operationType: "account_character_onboarding.create",
      operationId,
      requestHash,
      resultRef: character.id,
      status: "succeeded"
    },
    outboxEvent: {
      eventType: "character.created",
      aggregateType: "character",
      aggregateId: character.id,
      payload: {
        character_id: character.id,
        nickname: character.nickname,
        avatar_url: character.avatarUrl,
        revision: 1,
        occurred_at: createdAt.toISOString()
      }
    }
  };
  idempotencyStore.set(idempotencyKey, { requestHash, result });
  return result;
}

function createIntentRequestHash(command: CreateAccountCharacterCommand): string {
  return stableRequestHash({
    accountId: command.accountId,
    characterId: command.characterId,
    telegramUserId: command.telegramUserId,
    telegramUsername: command.telegramUsername ?? null,
    nickname: command.nickname ?? null,
    gender: command.gender,
    uploadedAvatarUrl: command.uploadedAvatarUrl ?? null,
    geoConsentGranted: command.geoConsentGranted,
    startingStatusRef: command.startingStatusRef ?? null,
    actorCanSetSystemGender: command.actorCanSetSystemGender === true
  });
}

function stableIdempotencyKey(accountId: string, operationId: string): string {
  return stableRequestHash({
    actorId: accountId,
    operationType: "account_character_onboarding.create",
    operationId
  });
}

function stableRequestHash(value: unknown): string {
  return `json:${JSON.stringify(value)}`;
}
