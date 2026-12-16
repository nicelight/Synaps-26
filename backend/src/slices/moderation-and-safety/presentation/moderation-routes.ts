import { commitAuditDrafts, type AuditEventStore } from "../../../platform/audit/index.js";
import { RbacError } from "../../../platform/rbac/index.js";
import { ModerationDomainError, type CharacterBlockRecord, type ReportRecord } from "../domain/moderation.js";
import {
  createBlockCommand,
  createReportCommand,
  createReportContextGrantCommand,
  removeBlockCommand,
  updateReportStatusCommand,
  ModerationCommandError,
  type CreateBlockRequest,
  type CreateReportContextGrantRequest,
  type CreateReportRequest,
  type ModerationCharacterActor,
  type ModerationIdempotencyStore,
  type RemoveBlockRequest,
  type UpdateReportStatusRequest
} from "../application/moderation-commands.js";
import {
  prepareModerationContextRead,
  readPreparedModerationContextMessages,
  ModerationContextQueryError,
  type ModerationContextMessagesAdapter,
  type AdminCaseChatMessagesResponse
} from "../application/moderation-context-query.js";
import type { AuditEventDraft } from "../application/moderation-events.js";
import type { SessionRbacContext } from "../../../platform/rbac/index.js";
import type { ModerationCaseGrantRecord, ConversationType } from "../domain/moderation.js";

export const moderationRoutes = {
  createReport: { method: "POST", path: "/api/v1/reports", auth: "character", operationId: true },
  createBlock: { method: "POST", path: "/api/v1/blocks", auth: "character", operationId: true },
  removeBlock: { method: "DELETE", path: "/api/v1/blocks/{blocked_character_id}", auth: "character", operationId: true },
  updateReportStatus: { method: "PATCH", path: "/api/v1/admin/reports/{report_id}", auth: "moderator/admin", operationId: true },
  createReportContextGrant: { method: "POST", path: "/api/v1/admin/reports/{report_id}/context-grants", auth: "moderator/admin", operationId: true },
  readReportContextMessages: { method: "GET", path: "/api/v1/admin/reports/{report_id}/context-chats/{grant_id}/messages", auth: "moderator/admin with active grant", operationId: false }
} as const;

export interface ErrorEnvelope {
  readonly error: { readonly code: string; readonly message: string; readonly details: Record<string, never> };
  readonly trace_id: string;
}

export type HandlerResult<TBody> = { readonly status: 200 | 201; readonly body: TBody } | { readonly status: 400 | 401 | 403 | 404 | 409; readonly body: ErrorEnvelope };

export async function handleCreateReportRequest(request: {
  readonly actor?: ModerationCharacterActor | null;
  readonly body: CreateReportRequest;
  readonly now?: Date;
  readonly traceId?: string;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: ModerationIdempotencyStore<ReturnType<typeof createReportCommand>>;
}): Promise<HandlerResult<ReturnType<typeof createReportCommand>["response"]>> {
  try {
    const result = createReportCommand({ actor: request.actor ?? null, request: request.body, now: request.now ?? new Date(), currentRevision: request.currentRevision, idempotencyStore: request.idempotencyStore });
    return { status: 201, body: result.response };
  } catch (error) {
    return moderationErrorResult(error, request.traceId ?? "moderation-report");
  }
}

export async function handleCreateBlockRequest(request: {
  readonly actor?: ModerationCharacterActor | null;
  readonly body: CreateBlockRequest;
  readonly now?: Date;
  readonly traceId?: string;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: ModerationIdempotencyStore<ReturnType<typeof createBlockCommand>>;
}): Promise<HandlerResult<ReturnType<typeof createBlockCommand>["response"]>> {
  try {
    const result = createBlockCommand({ actor: request.actor ?? null, request: request.body, now: request.now ?? new Date(), currentRevision: request.currentRevision, idempotencyStore: request.idempotencyStore });
    return { status: 201, body: result.response };
  } catch (error) {
    return moderationErrorResult(error, request.traceId ?? "moderation-block");
  }
}

export async function handleRemoveBlockRequest(request: {
  readonly actor?: ModerationCharacterActor | null;
  readonly params: { readonly blocked_character_id?: string };
  readonly body: RemoveBlockRequest;
  readonly existingBlock?: CharacterBlockRecord | null;
  readonly now?: Date;
  readonly traceId?: string;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: ModerationIdempotencyStore<ReturnType<typeof removeBlockCommand>>;
}): Promise<HandlerResult<ReturnType<typeof removeBlockCommand>["response"]>> {
  if (!request.params.blocked_character_id) {
    return { status: 400, body: errorEnvelope("REPORT_TARGET_REQUIRED", "Blocked character id is required.", request.traceId ?? "moderation-unblock") };
  }
  try {
    const result = removeBlockCommand({ actor: request.actor ?? null, blockedCharacterId: request.params.blocked_character_id, existingBlock: request.existingBlock ?? null, request: request.body, now: request.now ?? new Date(), currentRevision: request.currentRevision, idempotencyStore: request.idempotencyStore });
    return { status: 200, body: result.response };
  } catch (error) {
    return moderationErrorResult(error, request.traceId ?? "moderation-unblock");
  }
}

export async function handleUpdateReportStatusRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly params: { readonly report_id?: string };
  readonly body: UpdateReportStatusRequest;
  readonly findReport: (reportId: string) => ReportRecord | null | Promise<ReportRecord | null>;
  readonly now?: Date;
  readonly traceId?: string;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: ModerationIdempotencyStore<ReturnType<typeof updateReportStatusCommand>>;
}): Promise<HandlerResult<ReturnType<typeof updateReportStatusCommand>["response"]>> {
  const reportId = request.params.report_id ?? "";
  if (!reportId) {
    return { status: 400, body: errorEnvelope("REPORT_TARGET_REQUIRED", "Report id is required.", request.traceId ?? "moderation-report-status") };
  }
  try {
    const report = await request.findReport(reportId);
    const result = updateReportStatusCommand({ actor: request.actor ?? null, report, reportId, request: request.body, now: request.now ?? new Date(), currentRevision: request.currentRevision, idempotencyStore: request.idempotencyStore });
    return { status: 200, body: result.response };
  } catch (error) {
    return moderationErrorResult(error, request.traceId ?? "moderation-report-status");
  }
}

export async function handleCreateReportContextGrantRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly params: { readonly report_id?: string };
  readonly body: CreateReportContextGrantRequest;
  readonly findReport: (reportId: string) => ReportRecord | null | Promise<ReportRecord | null>;
  readonly now?: Date;
  readonly traceId?: string;
  readonly idempotencyStore?: ModerationIdempotencyStore<ReturnType<typeof createReportContextGrantCommand>>;
}): Promise<HandlerResult<ReturnType<typeof createReportContextGrantCommand>["response"]>> {
  const reportId = request.params.report_id ?? "";
  if (!reportId) {
    return { status: 400, body: errorEnvelope("REPORT_TARGET_REQUIRED", "Report id is required.", request.traceId ?? "moderation-grant") };
  }
  try {
    const report = await request.findReport(reportId);
    const result = createReportContextGrantCommand({ actor: request.actor ?? null, report, reportId, request: request.body, now: request.now ?? new Date(), idempotencyStore: request.idempotencyStore });
    return { status: 201, body: result.response };
  } catch (error) {
    return moderationErrorResult(error, request.traceId ?? "moderation-grant");
  }
}

export async function handleReadReportContextMessagesRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly params: { readonly report_id?: string; readonly grant_id?: string };
  readonly query: {
    readonly conversation_type?: ConversationType;
    readonly conversation_id?: string;
    readonly from?: string;
    readonly to?: string;
    readonly cursor?: string;
    readonly limit?: number;
  };
  readonly findReport: (reportId: string) => ReportRecord | null | Promise<ReportRecord | null>;
  readonly findGrant: (grantId: string) => ModerationCaseGrantRecord | null | Promise<ModerationCaseGrantRecord | null>;
  readonly auditStore?: AuditEventStore | null;
  readonly commitAuditEvents?: (drafts: readonly AuditEventDraft[]) => void | Promise<void>;
  readonly adapters: readonly ModerationContextMessagesAdapter[];
  readonly now?: Date;
  readonly traceId?: string;
}): Promise<HandlerResult<AdminCaseChatMessagesResponse>> {
  const reportId = request.params.report_id ?? "";
  const grantId = request.params.grant_id ?? "";
  if (!reportId) {
    return { status: 400, body: errorEnvelope("REPORT_TARGET_REQUIRED", "Report id is required.", request.traceId ?? "moderation-context") };
  }
  if (!grantId) {
    return { status: 400, body: errorEnvelope("CASE_GRANT_REQUIRED", "Case grant id is required.", request.traceId ?? "moderation-context") };
  }
  if (!request.query.conversation_type || !request.query.conversation_id) {
    return { status: 400, body: errorEnvelope("CASE_GRANT_SCOPE_DENIED", "Conversation type and id are required.", request.traceId ?? "moderation-context") };
  }
  try {
    const [report, grant] = await Promise.all([request.findReport(reportId), request.findGrant(grantId)]);
    const now = request.now ?? new Date();
    const prepared = prepareModerationContextRead({
      actor: request.actor ?? null,
      report,
      grant,
      conversationType: request.query.conversation_type,
      conversationId: request.query.conversation_id,
      now,
      from: request.query.from ? parseQueryDate(request.query.from) : null,
      to: request.query.to ? parseQueryDate(request.query.to) : null,
      cursor: request.query.cursor ?? null,
      limit: request.query.limit ?? null
    });
    const adapter = request.adapters.find((candidate) => candidate.conversationType === request.query.conversation_type);
    if (!adapter) {
      throw new ModerationContextQueryError("MODERATION_CONTEXT_SOURCE_UNSUPPORTED", "Conversation source is not supported for moderation context.");
    }
    await commitAuditDrafts({ drafts: prepared.auditEventDrafts, auditStore: request.auditStore, commitAuditEvents: request.commitAuditEvents });
    const response = await readPreparedModerationContextMessages({ prepared, adapter, now });
    return { status: 200, body: response };
  } catch (error) {
    return moderationErrorResult(error, request.traceId ?? "moderation-context");
  }
}

function moderationErrorResult(error: unknown, traceId: string): HandlerResult<never> {
  if (error instanceof ModerationDomainError || error instanceof ModerationCommandError || error instanceof ModerationContextQueryError || error instanceof RbacError) {
    return { status: statusForCode(error.code), body: errorEnvelope(error.code, error.message, traceId) };
  }
  return { status: 400, body: errorEnvelope("MODERATION_REQUEST_INVALID", "Moderation request is invalid.", traceId) };
}

function statusForCode(code: string): 400 | 401 | 403 | 404 | 409 {
  if (code === "CHARACTER_ACTOR_REQUIRED" || code === "AUTH_REQUIRED") {
    return 401;
  }
  if (code === "MODERATOR_ONLY" || code === "ADMIN_ONLY" || code === "BLOCK_SELF_FORBIDDEN" || code === "REPORT_TARGET_SELF_FORBIDDEN" || code === "CASE_GRANT_SCOPE_DENIED" || code === "CASE_GRANT_ACTOR_MISMATCH" || code === "CASE_GRANT_ROLE_INVALID") {
    return 403;
  }
  if (code === "REPORT_NOT_FOUND" || code === "CASE_GRANT_REQUIRED") {
    return 404;
  }
  if (code === "IDEMPOTENCY_MISMATCH") {
    return 409;
  }
  return 400;
}

function errorEnvelope(code: string, message: string, traceId: string): ErrorEnvelope {
  return { error: { code, message, details: {} }, trace_id: traceId };
}

function parseQueryDate(value: string): Date {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new ModerationContextQueryError("CASE_GRANT_TIME_WINDOW_INVALID", "Requested message window is invalid.");
  }
  return date;
}
