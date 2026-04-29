export type OutboxEventPayload = Readonly<Record<string, unknown>>;

export interface EventPayloadContract {
  readonly eventType: string;
  readonly owningSlice: string;
  readonly eventGroup: string;
  readonly allowedPayloadFields: readonly string[];
  readonly forbiddenPayloadFieldNames: readonly string[];
  readonly topicKeyPattern: RegExp;
}

export interface OutboxEventDraft {
  readonly eventType: string;
  readonly owningSlice: string;
  readonly eventGroup: string;
  readonly topicKey: string;
  readonly payload: OutboxEventPayload;
  readonly producerSource: string;
}

export class OutboxEventContractError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "OutboxEventContractError";
  }
}

const globalForbiddenPayloadFieldNames = [
  "verified_location",
  "verifiedLocation",
  "exact_coordinates",
  "exactCoordinates",
  "rawLocationPointDto",
  "raw_location_point_dto",
  "initData",
  "init_data",
  "telegram_hash",
  "telegramHash",
  "auth_hash",
  "authHash",
  "bot_token",
  "botToken",
  "webhook_secret",
  "webhookSecret",
  "session_secret",
  "sessionSecret",
  "access_token",
  "accessToken",
  "refresh_token",
  "refreshToken",
  "password",
  "private_chat_body",
  "privateChatBody",
  "location_proof",
  "locationProof",
  "anti_cheat_evidence",
  "antiCheatEvidence",
  "internal_moderation_notes",
  "internalModerationNotes",
  "moderation_notes",
  "moderationNotes"
] as const;

const globalForbiddenPayloadFieldNamePatterns = [
  /initdata/,
  /telegram.*hash/,
  /auth.*hash/,
  /bot.*token/,
  /webhook.*secret/,
  /session.*secret/,
  /access.*token/,
  /refresh.*token/,
  /password/,
  /secret/,
  /verified.*location/,
  /exact.*coord/,
  /raw.*location.*point/,
  /private.*chat.*body/,
  /location.*proof/,
  /anti.*cheat.*evidence/,
  /moderation.*note/
] as const;

export function assertOutboxEventDraftMatchesContract(
  draft: OutboxEventDraft,
  contract: EventPayloadContract
): void {
  if (draft.eventType !== contract.eventType) {
    throw new OutboxEventContractError("OUTBOX_EVENT_TYPE_INVALID", "Outbox event type does not match contract.");
  }
  if (draft.owningSlice !== contract.owningSlice) {
    throw new OutboxEventContractError("OUTBOX_OWNING_SLICE_INVALID", "Outbox owning slice does not match contract.");
  }
  if (draft.eventGroup !== contract.eventGroup) {
    throw new OutboxEventContractError("OUTBOX_EVENT_GROUP_INVALID", "Outbox event group does not match contract.");
  }
  if (!contract.topicKeyPattern.test(draft.topicKey)) {
    throw new OutboxEventContractError("OUTBOX_TOPIC_KEY_INVALID", "Outbox topic key does not match contract.");
  }

  assertPayloadAllowlist(draft.payload, contract.allowedPayloadFields);
  assertForbiddenFieldsAbsent(draft.payload, contract.forbiddenPayloadFieldNames);
}

export function assertPayloadAllowlist(payload: OutboxEventPayload, allowedFields: readonly string[]): void {
  const allowed = new Set(allowedFields);
  for (const field of Object.keys(payload)) {
    if (!allowed.has(field)) {
      throw new OutboxEventContractError("OUTBOX_PAYLOAD_FIELD_NOT_ALLOWED", `Outbox payload field is not allowlisted: ${field}`);
    }
  }
}

export function assertForbiddenFieldsAbsent(payload: unknown, forbiddenFieldNames: readonly string[]): void {
  const forbidden = new Set([
    ...globalForbiddenPayloadFieldNames,
    ...forbiddenFieldNames
  ].map(normalizeFieldName));
  const found = findForbiddenField(payload, forbidden, globalForbiddenPayloadFieldNamePatterns);
  if (found) {
    throw new OutboxEventContractError("OUTBOX_PAYLOAD_FORBIDDEN_FIELD", `Outbox payload contains forbidden field: ${found}`);
  }
}

function findForbiddenField(
  value: unknown,
  forbidden: ReadonlySet<string>,
  forbiddenPatterns: readonly RegExp[]
): string | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findForbiddenField(item, forbidden, forbiddenPatterns);
      if (found) {
        return found;
      }
    }
    return null;
  }
  if (!isRecord(value)) {
    return null;
  }

  for (const [key, nestedValue] of Object.entries(value)) {
    const normalizedKey = normalizeFieldName(key);
    if (forbidden.has(normalizedKey) || forbiddenPatterns.some((pattern) => pattern.test(normalizedKey))) {
      return key;
    }
    const found = findForbiddenField(nestedValue, forbidden, forbiddenPatterns);
    if (found) {
      return found;
    }
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeFieldName(fieldName: string): string {
  return fieldName.replace(/[_-]/g, "").toLowerCase();
}
