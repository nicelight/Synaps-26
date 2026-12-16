import {
  sendDistrictMessage,
  DistrictMessageCommandError,
  type AuthorizedDistrictChatActor,
  type DistrictChatRecordForWrite,
  type DistrictMessageIdempotencyStore,
  type SendDistrictMessageRequest,
  type SendDistrictMessageResult
} from "../application/district-message-command.js";

export const districtMessagesRoute = {
  method: "POST",
  path: "/api/v1/districts/{district_id}/chat/messages",
  auth: "character",
  operationId: true
} as const;

export interface SendDistrictMessageHttpRequest {
  readonly actor?: AuthorizedDistrictChatActor | null;
  readonly params: {
    readonly district_id?: string;
  };
  readonly body: SendDistrictMessageRequest;
  readonly findDistrictChat: (districtId: string) => DistrictChatRecordForWrite | null | Promise<DistrictChatRecordForWrite | null>;
  readonly currentRevision?: bigint;
  readonly now?: Date;
  readonly traceId?: string;
  readonly idempotencyStore?: DistrictMessageIdempotencyStore;
  readonly authorPublic?: {
    readonly nickname?: string | null;
  } | null;
}

export interface DistrictMessageResponse {
  readonly id: string;
  readonly chat_type: "district";
  readonly chat_id: string;
  readonly author_character_id: string;
  readonly author?: {
    readonly nickname?: string | null;
  } | null;
  readonly message_type: "text";
  readonly body: string;
  readonly media_url: null;
  readonly media_expires_at: null;
  readonly preview_text: string;
  readonly created_at: string;
  readonly revision: string;
  readonly idempotency: {
    readonly operation_id: string;
    readonly replayed: boolean;
  };
}

export interface ErrorEnvelope {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details: Record<string, never>;
  };
  readonly trace_id: string;
}

export type SendDistrictMessageHandlerResult =
  | { readonly status: 200; readonly body: DistrictMessageResponse }
  | { readonly status: 400 | 401 | 403 | 404 | 409; readonly body: ErrorEnvelope };

export async function handleSendDistrictMessageRequest(
  request: SendDistrictMessageHttpRequest
): Promise<SendDistrictMessageHandlerResult> {
  const districtId = request.params.district_id ?? "";
  if (!districtId) {
    return errorResult(400, "DISTRICT_ID_REQUIRED", "District id is required.", request.traceId);
  }

  try {
    const district = await request.findDistrictChat(districtId);
    const result = sendDistrictMessage({
      actor: request.actor ?? null,
      district,
      request: request.body,
      currentRevision: request.currentRevision,
      occurredAt: request.now ?? new Date(),
      idempotencyStore: request.idempotencyStore,
      authorPublic: request.authorPublic ?? null
    });
    return { status: 200, body: toResponse(result, request.authorPublic ?? null) };
  } catch (error) {
    return toDistrictMessageErrorResult(error, request.traceId ?? "trace-district-chat");
  }
}

function toResponse(
  result: SendDistrictMessageResult,
  authorPublic: SendDistrictMessageHttpRequest["authorPublic"]
): DistrictMessageResponse {
  return {
    id: result.message.messageId,
    chat_type: "district",
    chat_id: result.chatId,
    author_character_id: result.message.authorCharacterId,
    author: authorPublic ?? null,
    message_type: result.message.messageType,
    body: result.message.body,
    media_url: null,
    media_expires_at: null,
    preview_text: result.message.body,
    created_at: result.message.createdAt.toISOString(),
    revision: result.revision,
    idempotency: {
      operation_id: result.idempotency.operationId,
      replayed: result.idempotency.replayed
    }
  };
}

function toDistrictMessageErrorResult(error: unknown, traceId: string): SendDistrictMessageHandlerResult {
  if (error instanceof DistrictMessageCommandError) {
    return { status: statusForErrorCode(error.code), body: errorEnvelope(error.code, error.message, traceId) };
  }
  return { status: 400, body: errorEnvelope("DISTRICT_MESSAGE_INVALID", "District message request is invalid.", traceId) };
}

function statusForErrorCode(code: string): 400 | 401 | 403 | 404 | 409 {
  if (code === "DISTRICT_ACTOR_REQUIRED") {
    return 401;
  }
  if (code === "DISTRICT_NOT_FOUND") {
    return 404;
  }
  if (code === "IDEMPOTENCY_MISMATCH") {
    return 409;
  }
  if (code === "DISTRICT_WRITE_FORBIDDEN" || code === "LOCATION_NOT_IN_DISTRICT" || code === "LOCATION_STALE" || code === "LOCATION_SUSPICIOUS" || code === "LOCATION_ACCURACY_LOW") {
    return 403;
  }
  return 400;
}

function errorResult(status: 400, code: string, message: string, traceId?: string): { readonly status: 400; readonly body: ErrorEnvelope };
function errorResult(status: 400 | 401 | 403 | 404 | 409, code: string, message: string, traceId = "district-chat"): SendDistrictMessageHandlerResult {
  return {
    status,
    body: errorEnvelope(code, message, traceId)
  } as SendDistrictMessageHandlerResult;
}

function errorEnvelope(code: string, message: string, traceId: string): ErrorEnvelope {
  return {
    error: {
      code,
      message,
      details: {}
    },
    trace_id: traceId
  };
}
