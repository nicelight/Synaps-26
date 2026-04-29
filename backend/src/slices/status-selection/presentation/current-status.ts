import { StatusSelectionDomainError } from "../domain/status-catalog.js";
import {
  setCharacterCurrentStatus,
  StatusMutationApplicationError,
  type AuthorizedStatusActor,
  type CharacterSocialStateResponse,
  type SetCharacterStatusRequest,
  type StatusMutationIdempotencyStore
} from "../application/current-status-mutation.js";
import type { StatusEligibilityInput } from "../domain/status-mutation.js";

export const characterStatusRoute = {
  method: "POST",
  path: "/api/v1/characters/me/status",
  auth: "character",
  operationId: true
} as const;

export interface SetCharacterStatusHttpRequest {
  readonly actor?: AuthorizedStatusActor | null;
  readonly body: SetCharacterStatusRequest;
  readonly eligibility?: StatusEligibilityInput | null;
  readonly currentRevision?: bigint;
  readonly now?: Date;
  readonly traceId?: string;
  readonly idempotencyStore?: StatusMutationIdempotencyStore;
}

export type SetCharacterStatusHandlerResult =
  | {
      readonly status: 200;
      readonly body: CharacterSocialStateResponse;
    }
  | {
      readonly status: 400 | 401 | 409 | 423;
      readonly body: StatusErrorEnvelope;
    };

export interface StatusErrorEnvelope {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details: Record<string, never>;
  };
  readonly trace_id: string;
}

export function handleSetCharacterStatusRequest(request: SetCharacterStatusHttpRequest): SetCharacterStatusHandlerResult {
  try {
    const result = setCharacterCurrentStatus({
      actor: request.actor ?? null,
      request: request.body,
      eligibility: request.eligibility ?? { hasActiveFamilyMembership: false, establishedFriendsCount: 0 },
      currentRevision: request.currentRevision,
      occurredAt: request.now ?? new Date(),
      idempotencyStore: request.idempotencyStore
    });
    return { status: 200, body: result.response };
  } catch (error) {
    return toStatusMutationErrorResult(error, request.traceId ?? "trace-status-selection");
  }
}

function toStatusMutationErrorResult(error: unknown, traceId: string): SetCharacterStatusHandlerResult {
  if (error instanceof StatusSelectionDomainError) {
    return {
      status: error.code === "CUSTOM_STATUS_LOCKED" ? 423 : 400,
      body: errorEnvelope(error.code, error.message, traceId)
    };
  }
  if (error instanceof StatusMutationApplicationError) {
    const status = error.code === "CHARACTER_ACTOR_REQUIRED" ? 401 : error.code === "IDEMPOTENCY_MISMATCH" ? 409 : 400;
    return { status, body: errorEnvelope(error.code, error.message, traceId) };
  }
  return { status: 400, body: errorEnvelope("STATUS_REQUIRED", "Status request is invalid.", traceId) };
}

function errorEnvelope(code: string, message: string, traceId: string): StatusErrorEnvelope {
  return {
    error: {
      code,
      message,
      details: {}
    },
    trace_id: traceId
  };
}
