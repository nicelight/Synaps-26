import { requirePermission, type AccountRole, type SessionRbacContext } from "../../../platform/rbac/index.js";
import {
  createCharacterBlock,
  createReport,
  createReportContextGrant,
  removeCharacterBlock,
  updateReportStatus,
  type CharacterBlockRecord,
  type ConversationType,
  type ModerationCaseGrantRecord,
  type ReportReasonCode,
  type ReportRecord,
  type ReportStatus
} from "../domain/moderation.js";
import {
  auditGrantPayload,
  createCharacterBlockedOutboxDraft,
  createCharacterUnblockedOutboxDraft,
  createModerationAuditDraft,
  createReportCreatedOutboxDraft,
  createReportStatusUpdatedOutboxDraft,
  type AuditEventDraft,
  type ModerationOutboxDraft
} from "./moderation-events.js";

export const createReportOperationType = "moderation.report.create";
export const createBlockOperationType = "moderation.block.create";
export const removeBlockOperationType = "moderation.block.remove";
export const updateReportStatusOperationType = "moderation.report.status.update";
export const createReportContextGrantOperationType = "moderation.report.context-grant.create";

export interface ModerationCharacterActor {
  readonly accountId: string;
  readonly characterId: string;
}

export interface CreateReportRequest {
  readonly operation_id: string;
  readonly report_id: string;
  readonly target_character_id?: string | null;
  readonly reason_code: ReportReasonCode;
  readonly description?: string | null;
  readonly conversation_type?: ConversationType | null;
  readonly conversation_id?: string | null;
  readonly message_id?: string | null;
}

export interface CreateBlockRequest {
  readonly operation_id: string;
  readonly blocked_character_id: string;
}

export interface RemoveBlockRequest {
  readonly operation_id: string;
}

export interface UpdateReportStatusRequest {
  readonly operation_id: string;
  readonly status: ReportStatus;
}

export interface CreateReportContextGrantRequest {
  readonly operation_id: string;
  readonly grant_id: string;
  readonly reason_code: string;
  readonly conversation_type: ConversationType;
  readonly conversation_ids: readonly string[];
  readonly participant_ids: readonly string[];
  readonly message_from: string;
  readonly message_to: string;
  readonly expires_at?: string | null;
}

export interface ReportResponse {
  readonly report: {
    readonly report_id: string;
    readonly reporter_character_id: string;
    readonly target_character_id: string;
    readonly reason_code: ReportReasonCode;
    readonly status: ReportStatus;
    readonly conversation_type: ConversationType | null;
    readonly conversation_id: string | null;
    readonly message_id: string | null;
    readonly created_at: string;
    readonly updated_at: string;
    readonly revision: string;
  };
  readonly idempotency: IdempotencyResponse;
}

export interface BlockResponse {
  readonly block: {
    readonly blocker_character_id: string;
    readonly blocked_character_id: string;
    readonly state: CharacterBlockRecord["state"];
    readonly created_at: string;
    readonly removed_at: string | null;
    readonly revision: string;
  };
  readonly idempotency: IdempotencyResponse;
}

export interface CaseGrantResponse {
  readonly grant: {
    readonly grant_id: string;
    readonly report_id: string;
    readonly grant_type: ModerationCaseGrantRecord["grantType"];
    readonly conversation_type: ConversationType;
    readonly conversation_ids: readonly string[];
    readonly participant_ids: readonly string[];
    readonly message_from: string;
    readonly message_to: string;
    readonly expires_at: string;
    readonly created_at: string;
  };
  readonly idempotency: IdempotencyResponse;
}

interface IdempotencyResponse {
  readonly operation_id: string;
  readonly replayed: boolean;
}

interface ModerationResultBase {
  readonly response: { readonly idempotency: IdempotencyResponse };
  readonly outboxEventDrafts: readonly ModerationOutboxDraft[];
  readonly auditEventDrafts: readonly AuditEventDraft[];
  readonly idempotency: {
    readonly key: string;
    readonly operationType: string;
    readonly operationId: string;
    readonly requestHash: string;
    readonly replayed: boolean;
  };
}

export interface CreateReportResult extends ModerationResultBase {
  readonly report: ReportRecord;
  readonly response: ReportResponse;
}

export interface CreateBlockResult extends ModerationResultBase {
  readonly block: CharacterBlockRecord;
  readonly response: BlockResponse;
}

export interface RemoveBlockResult extends ModerationResultBase {
  readonly block: CharacterBlockRecord;
  readonly response: BlockResponse;
}

export interface UpdateReportStatusResult extends ModerationResultBase {
  readonly report: ReportRecord;
  readonly response: ReportResponse;
}

export interface CreateReportContextGrantResult extends ModerationResultBase {
  readonly grant: ModerationCaseGrantRecord;
  readonly response: CaseGrantResponse;
}

export interface ModerationIdempotencyRecord<TResult extends ModerationResultBase> {
  readonly key: string;
  readonly requestHash: string;
  readonly result: TResult;
}

export interface ModerationIdempotencyStore<TResult extends ModerationResultBase> {
  get(key: string): ModerationIdempotencyRecord<TResult> | undefined;
  set(record: ModerationIdempotencyRecord<TResult>): void;
}

export class ModerationCommandError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "ModerationCommandError";
  }
}

export function createReportCommand(command: {
  readonly actor: ModerationCharacterActor | null;
  readonly request: CreateReportRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: ModerationIdempotencyStore<CreateReportResult>;
}): CreateReportResult {
  const actor = requireCharacterActor(command.actor);
  return executeIdempotent({
    actorId: actor.characterId,
    operationType: createReportOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ request: command.request }),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const report = createReport({
        reportId: command.request.report_id,
        reporterCharacterId: actor.characterId,
        targetCharacterId: command.request.target_character_id,
        reasonCode: command.request.reason_code,
        description: command.request.description,
        conversationType: command.request.conversation_type,
        conversationId: command.request.conversation_id,
        messageId: command.request.message_id,
        now: command.now
      });
      const revision = nextRevision(command.currentRevision);
      return {
        report,
        response: reportResponse(report, revision, idempotency),
        outboxEventDrafts: [createReportCreatedOutboxDraft({ report, revision, occurredAt: command.now })],
        auditEventDrafts: [createModerationAuditDraft({
          auditType: "report.created",
          actorAccountId: actor.accountId,
          actorCharacterId: actor.characterId,
          targetRef: `report:${report.reportId}`,
          payload: { report_id: report.reportId, target_character_id: report.targetCharacterId, reason_code: report.reasonCode },
          occurredAt: command.now
        })],
        idempotency
      };
    }
  });
}

export function createBlockCommand(command: {
  readonly actor: ModerationCharacterActor | null;
  readonly request: CreateBlockRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: ModerationIdempotencyStore<CreateBlockResult>;
}): CreateBlockResult {
  const actor = requireCharacterActor(command.actor);
  return executeIdempotent({
    actorId: actor.characterId,
    operationType: createBlockOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ request: command.request }),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const block = createCharacterBlock({ blockerCharacterId: actor.characterId, blockedCharacterId: command.request.blocked_character_id, now: command.now });
      const revision = nextRevision(command.currentRevision);
      return {
        block,
        response: blockResponse(block, revision, idempotency),
        outboxEventDrafts: [createCharacterBlockedOutboxDraft({ block, revision, occurredAt: command.now })],
        auditEventDrafts: [createModerationAuditDraft({
          auditType: "character.blocked",
          actorAccountId: actor.accountId,
          actorCharacterId: actor.characterId,
          targetRef: `character:${block.blockedCharacterId}`,
          payload: { blocker_character_id: block.blockerCharacterId, blocked_character_id: block.blockedCharacterId },
          occurredAt: command.now
        })],
        idempotency
      };
    }
  });
}

export function removeBlockCommand(command: {
  readonly actor: ModerationCharacterActor | null;
  readonly blockedCharacterId: string;
  readonly existingBlock?: CharacterBlockRecord | null;
  readonly request: RemoveBlockRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: ModerationIdempotencyStore<RemoveBlockResult>;
}): RemoveBlockResult {
  const actor = requireCharacterActor(command.actor);
  return executeIdempotent({
    actorId: actor.characterId,
    operationType: removeBlockOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ blockedCharacterId: command.blockedCharacterId, request: command.request }),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const block = removeCharacterBlock({ existing: command.existingBlock ?? null, blockerCharacterId: actor.characterId, blockedCharacterId: command.blockedCharacterId, now: command.now });
      const revision = nextRevision(command.currentRevision);
      return {
        block,
        response: blockResponse(block, revision, idempotency),
        outboxEventDrafts: [createCharacterUnblockedOutboxDraft({ block, revision, occurredAt: command.now })],
        auditEventDrafts: [createModerationAuditDraft({
          auditType: "character.unblocked",
          actorAccountId: actor.accountId,
          actorCharacterId: actor.characterId,
          targetRef: `character:${block.blockedCharacterId}`,
          payload: { blocker_character_id: block.blockerCharacterId, blocked_character_id: block.blockedCharacterId },
          occurredAt: command.now
        })],
        idempotency
      };
    }
  });
}

export function updateReportStatusCommand(command: {
  readonly actor: SessionRbacContext | null;
  readonly report: ReportRecord | null;
  readonly reportId: string;
  readonly request: UpdateReportStatusRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: ModerationIdempotencyStore<UpdateReportStatusResult>;
}): UpdateReportStatusResult {
  requirePermission(command.actor, "moderation.report.review");
  const actor = requireSessionActor(command.actor);
  if (!command.report) {
    throw new ModerationCommandError("REPORT_NOT_FOUND", "Report was not found.");
  }
  return executeIdempotent({
    actorId: actor.accountId,
    operationType: updateReportStatusOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ reportId: command.reportId, request: command.request }),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const report = updateReportStatus({ report: command.report as ReportRecord, status: command.request.status, now: command.now });
      const revision = nextRevision(command.currentRevision);
      return {
        report,
        response: reportResponse(report, revision, idempotency),
        outboxEventDrafts: [createReportStatusUpdatedOutboxDraft({ report, revision, occurredAt: command.now })],
        auditEventDrafts: [createModerationAuditDraft({
          auditType: "report.status_updated",
          actorAccountId: actor.accountId,
          actorCharacterId: actor.characterId ?? null,
          targetRef: `report:${report.reportId}`,
          payload: { report_id: report.reportId, status: report.status },
          occurredAt: command.now
        })],
        idempotency
      };
    }
  });
}

export function createReportContextGrantCommand(command: {
  readonly actor: SessionRbacContext | null;
  readonly report: ReportRecord | null;
  readonly reportId: string;
  readonly request: CreateReportContextGrantRequest;
  readonly now: Date;
  readonly idempotencyStore?: ModerationIdempotencyStore<CreateReportContextGrantResult>;
}): CreateReportContextGrantResult {
  requirePermission(command.actor, "moderation.case.grant");
  const actor = requireSessionActor(command.actor);
  if (!command.report) {
    throw new ModerationCommandError("REPORT_NOT_FOUND", "Report was not found.");
  }
  return executeIdempotent({
    actorId: actor.accountId,
    operationType: createReportContextGrantOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ reportId: command.reportId, request: command.request }),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const grant = createReportContextGrant({
        grantId: command.request.grant_id,
        report: command.report as ReportRecord,
        actorAccountId: actor.accountId,
        actorRole: strongestCaseRole(actor.roles),
        reasonCode: command.request.reason_code,
        conversationType: command.request.conversation_type,
        conversationIds: command.request.conversation_ids,
        participantIds: command.request.participant_ids,
        messageFrom: parseDate(command.request.message_from, "CASE_GRANT_TIME_WINDOW_INVALID"),
        messageTo: parseDate(command.request.message_to, "CASE_GRANT_TIME_WINDOW_INVALID"),
        expiresAt: command.request.expires_at ? parseDate(command.request.expires_at, "CASE_GRANT_EXPIRY_INVALID") : undefined,
        now: command.now
      });
      return {
        grant,
        response: caseGrantResponse(grant, idempotency),
        outboxEventDrafts: [],
        auditEventDrafts: [createModerationAuditDraft({
          auditType: "moderation.case_grant.created",
          actorAccountId: actor.accountId,
          actorCharacterId: actor.characterId ?? null,
          targetRef: `report:${grant.reportId}:grant:${grant.grantId}`,
          payload: auditGrantPayload(grant),
          occurredAt: command.now
        })],
        idempotency
      };
    }
  });
}

export function createInMemoryModerationIdempotencyStore<TResult extends ModerationResultBase>(): ModerationIdempotencyStore<TResult> {
  const records = new Map<string, ModerationIdempotencyRecord<TResult>>();
  return {
    get: (key) => records.get(key),
    set: (record) => {
      records.set(record.key, record);
    }
  };
}

function executeIdempotent<TResult extends ModerationResultBase>(input: {
  readonly actorId: string;
  readonly operationType: string;
  readonly operationId: string;
  readonly requestHash: string;
  readonly store?: ModerationIdempotencyStore<TResult>;
  readonly build: (idempotency: TResult["idempotency"]) => TResult;
}): TResult {
  if (!input.operationId) {
    throw new ModerationCommandError("OPERATION_ID_REQUIRED", "operation_id is required for moderation mutations.");
  }
  const key = moderationOperationKey(input.actorId, input.operationType, input.operationId);
  const stored = input.store?.get(key);
  if (stored) {
    if (stored.requestHash !== input.requestHash) {
      throw new ModerationCommandError("IDEMPOTENCY_MISMATCH", "operation_id was already used with a different payload.");
    }
    return markReplayed(stored.result);
  }
  const result = input.build({ key, operationType: input.operationType, operationId: input.operationId, requestHash: input.requestHash, replayed: false });
  input.store?.set({ key, requestHash: input.requestHash, result });
  return result;
}

export function moderationOperationKey(actorId: string, operationType: string, operationId: string): string {
  return `${actorId}:${operationType}:${operationId}`;
}

function requireCharacterActor(actor: ModerationCharacterActor | null): ModerationCharacterActor {
  if (!actor?.accountId || !actor.characterId) {
    throw new ModerationCommandError("CHARACTER_ACTOR_REQUIRED", "Authorized character actor is required.");
  }
  return actor;
}

function requireSessionActor(actor: SessionRbacContext | null): SessionRbacContext {
  if (!actor?.accountId) {
    throw new ModerationCommandError("AUTH_REQUIRED", "Authenticated session is required.");
  }
  return actor;
}

function reportResponse(report: ReportRecord, revision: string, idempotency: ModerationResultBase["idempotency"]): ReportResponse {
  return {
    report: {
      report_id: report.reportId,
      reporter_character_id: report.reporterCharacterId,
      target_character_id: report.targetCharacterId,
      reason_code: report.reasonCode,
      status: report.status,
      conversation_type: report.conversationType,
      conversation_id: report.conversationId,
      message_id: report.messageId,
      created_at: report.createdAt.toISOString(),
      updated_at: report.updatedAt.toISOString(),
      revision
    },
    idempotency: { operation_id: idempotency.operationId, replayed: idempotency.replayed }
  };
}

function blockResponse(block: CharacterBlockRecord, revision: string, idempotency: ModerationResultBase["idempotency"]): BlockResponse {
  return {
    block: {
      blocker_character_id: block.blockerCharacterId,
      blocked_character_id: block.blockedCharacterId,
      state: block.state,
      created_at: block.createdAt.toISOString(),
      removed_at: block.removedAt?.toISOString() ?? null,
      revision
    },
    idempotency: { operation_id: idempotency.operationId, replayed: idempotency.replayed }
  };
}

function caseGrantResponse(grant: ModerationCaseGrantRecord, idempotency: ModerationResultBase["idempotency"]): CaseGrantResponse {
  return {
    grant: {
      grant_id: grant.grantId,
      report_id: grant.reportId,
      grant_type: grant.grantType,
      conversation_type: grant.conversationType,
      conversation_ids: grant.conversationIds,
      participant_ids: grant.participantIds,
      message_from: grant.messageFrom.toISOString(),
      message_to: grant.messageTo.toISOString(),
      expires_at: grant.expiresAt.toISOString(),
      created_at: grant.createdAt.toISOString()
    },
    idempotency: { operation_id: idempotency.operationId, replayed: idempotency.replayed }
  };
}

function nextRevision(currentRevision: bigint | undefined): string {
  return ((currentRevision ?? 0n) + 1n).toString();
}

function stableHash(value: unknown): string {
  return JSON.stringify(value);
}

function markReplayed<TResult extends ModerationResultBase>(result: TResult): TResult {
  return {
    ...result,
    response: {
      ...result.response,
      idempotency: { operation_id: result.idempotency.operationId, replayed: true }
    },
    idempotency: { ...result.idempotency, replayed: true }
  } as TResult;
}

function strongestCaseRole(roles: readonly AccountRole[]): "moderator" | "admin" | "super_admin" {
  if (roles.includes("super_admin")) {
    return "super_admin";
  }
  if (roles.includes("admin")) {
    return "admin";
  }
  return "moderator";
}

function parseDate(value: string, code: string): Date {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new ModerationCommandError(code, "Date value is invalid.");
  }
  return date;
}
