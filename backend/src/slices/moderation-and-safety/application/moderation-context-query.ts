import { requirePermission, type SessionRbacContext } from "../../../platform/rbac/index.js";
import { type ConversationType, type ModerationCaseGrantRecord, type ReportRecord } from "../domain/moderation.js";
import { createModerationAuditDraft, type AuditEventDraft } from "./moderation-events.js";

export const defaultModerationContextLimit = 50;
export const maxModerationContextLimit = 100;

export interface ModerationContextMessageRecord {
  readonly conversationType: ConversationType;
  readonly conversationId: string;
  readonly messageId: string;
  readonly authorCharacterId: string;
  readonly authorPublicNickname?: string | null;
  readonly messageType: "text" | "media";
  readonly body?: string | null;
  readonly previewText?: string | null;
  readonly mediaType?: string | null;
  readonly mediaUrl?: string | null;
  readonly mediaExpiresAt?: Date | null;
  readonly createdAt: Date;
  readonly deletedForUsers?: boolean;
  readonly verifiedLocation?: unknown;
  readonly telegramInitData?: unknown;
}

export interface ModerationContextMessagesAdapter {
  readonly conversationType: ConversationType;
  readonly listMessages: (input: {
    readonly conversationId: string;
    readonly from: Date;
    readonly to: Date;
    readonly limit: number;
    readonly cursor?: string | null;
  }) => readonly ModerationContextMessageRecord[] | Promise<readonly ModerationContextMessageRecord[]>;
}

export interface AdminCaseChatMessageDto {
  readonly message_id: string;
  readonly conversation_type: ConversationType;
  readonly conversation_id: string;
  readonly author_character_id: string;
  readonly author_public_nickname: string | null;
  readonly message_type: "text" | "media";
  readonly body: string | null;
  readonly preview_text: string | null;
  readonly media: {
    readonly media_type: string | null;
    readonly expired: boolean;
    readonly expires_at: string | null;
  } | null;
  readonly created_at: string;
  readonly deleted_for_users: boolean;
}

export interface AdminCaseChatMessagesResponse {
  readonly grant_id: string;
  readonly report_id: string;
  readonly conversation_type: ConversationType;
  readonly conversation_id: string;
  readonly messages: readonly AdminCaseChatMessageDto[];
  readonly next_cursor: string | null;
}

export interface ReadModerationContextMessagesResult {
  readonly response: AdminCaseChatMessagesResponse;
  readonly auditEventDrafts: readonly AuditEventDraft[];
}

export interface PreparedModerationContextRead {
  readonly grant: ModerationCaseGrantRecord;
  readonly conversationId: string;
  readonly from: Date;
  readonly to: Date;
  readonly cursor: string | null;
  readonly limit: number;
  readonly auditEventDrafts: readonly AuditEventDraft[];
}

export class ModerationContextQueryError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "ModerationContextQueryError";
  }
}

export async function readModerationContextMessages(input: {
  readonly actor: SessionRbacContext | null;
  readonly report: ReportRecord | null;
  readonly grant: ModerationCaseGrantRecord | null;
  readonly conversationType: ConversationType;
  readonly conversationId: string;
  readonly adapters: readonly ModerationContextMessagesAdapter[];
  readonly now: Date;
  readonly from?: Date | null;
  readonly to?: Date | null;
  readonly cursor?: string | null;
  readonly limit?: number | null;
}): Promise<ReadModerationContextMessagesResult> {
  const prepared = prepareModerationContextRead(input);
  const adapter = input.adapters.find((candidate) => candidate.conversationType === input.conversationType);
  if (!adapter) {
    throw new ModerationContextQueryError("MODERATION_CONTEXT_SOURCE_UNSUPPORTED", "Conversation source is not supported for moderation context.");
  }
  const response = await readPreparedModerationContextMessages({ prepared, adapter, now: input.now });
  return {
    response,
    auditEventDrafts: [{
      ...prepared.auditEventDrafts[0],
      payload: { ...prepared.auditEventDrafts[0].payload, result_count: response.messages.length }
    }]
  };
}

export function prepareModerationContextRead(input: {
  readonly actor: SessionRbacContext | null;
  readonly report: ReportRecord | null;
  readonly grant: ModerationCaseGrantRecord | null;
  readonly conversationType: ConversationType;
  readonly conversationId: string;
  readonly now: Date;
  readonly from?: Date | null;
  readonly to?: Date | null;
  readonly cursor?: string | null;
  readonly limit?: number | null;
}): PreparedModerationContextRead {
  requirePermission(input.actor, "moderation.report.review");
  const actor = requireContextActor(input.actor);
  const grant = validateActiveGrant({ actor, report: input.report, grant: input.grant, now: input.now });
  const conversationId = input.conversationId.trim();
  if (!conversationId) {
    throw new ModerationContextQueryError("CASE_GRANT_SCOPE_DENIED", "Conversation scope is required for moderation context.");
  }
  if (input.conversationType !== grant.conversationType || !grant.conversationIds.includes(conversationId)) {
    throw new ModerationContextQueryError("CASE_GRANT_SCOPE_DENIED", "Conversation is outside the active case grant scope.");
  }

  const window = effectiveWindow({ grant, from: input.from ?? null, to: input.to ?? null });
  const limit = normalizeLimit(input.limit ?? null);
  const auditEventDraft = createModerationAuditDraft({
    auditType: "moderation.context_viewed",
    actorAccountId: actor.accountId,
    actorCharacterId: actor.characterId ?? null,
    targetRef: `report:${grant.reportId}:grant:${grant.grantId}:conversation:${conversationId}`,
    payload: {
      report_id: grant.reportId,
      grant_id: grant.grantId,
      conversation_type: grant.conversationType,
      conversation_count: 1,
      message_from: window.from.toISOString(),
      message_to: window.to.toISOString(),
      result_count: null,
      cursor_provided: Boolean(input.cursor)
    },
    occurredAt: input.now
  });

  return {
    grant,
    conversationId,
    from: window.from,
    to: window.to,
    cursor: input.cursor ?? null,
    limit,
    auditEventDrafts: [auditEventDraft]
  };
}

export async function readPreparedModerationContextMessages(input: {
  readonly prepared: PreparedModerationContextRead;
  readonly adapter: ModerationContextMessagesAdapter;
  readonly now: Date;
}): Promise<AdminCaseChatMessagesResponse> {
  const rawMessages = await input.adapter.listMessages({
    conversationId: input.prepared.conversationId,
    from: input.prepared.from,
    to: input.prepared.to,
    limit: input.prepared.limit,
    cursor: input.prepared.cursor
  });
  const messages = rawMessages
    .filter((message) => isInsideGrantScope({ message, grant: input.prepared.grant, conversationId: input.prepared.conversationId, now: input.now }))
    .slice(0, input.prepared.limit)
    .map((message) => safeMessageDto(message, input.now));

  return {
    grant_id: input.prepared.grant.grantId,
    report_id: input.prepared.grant.reportId,
    conversation_type: input.prepared.grant.conversationType,
    conversation_id: input.prepared.conversationId,
    messages,
    next_cursor: rawMessages.length > input.prepared.limit ? messages.at(-1)?.message_id ?? null : null
  };
}

function validateActiveGrant(input: {
  readonly actor: SessionRbacContext;
  readonly report: ReportRecord | null;
  readonly grant: ModerationCaseGrantRecord | null;
  readonly now: Date;
}): ModerationCaseGrantRecord {
  const grant = input.grant;
  if (!grant) {
    throw new ModerationContextQueryError("CASE_GRANT_REQUIRED", "Active case grant is required for moderation context.");
  }
  if (!input.report || input.report.reportId !== grant.reportId) {
    throw new ModerationContextQueryError("REPORT_NOT_FOUND", "Report was not found.");
  }
  if (input.report.status !== "open" && input.report.status !== "reviewing") {
    throw new ModerationContextQueryError("REPORT_NOT_OPEN", "Report context requires an open report.");
  }
  if (grant.grantType !== "report_context") {
    throw new ModerationContextQueryError("CASE_GRANT_TYPE_UNSUPPORTED", "Grant type is not supported for report context retrieval.");
  }
  if (grant.actorAccountId !== input.actor.accountId) {
    throw new ModerationContextQueryError("CASE_GRANT_ACTOR_MISMATCH", "Case grant belongs to another actor.");
  }
  if (!actorStillHasGrantRole(input.actor, grant.actorRole)) {
    throw new ModerationContextQueryError("CASE_GRANT_ROLE_INVALID", "Actor no longer has the role required by this grant.");
  }
  if (grant.expiresAt.getTime() <= input.now.getTime()) {
    throw new ModerationContextQueryError("CASE_GRANT_EXPIRED", "Case grant has expired.");
  }
  if (grant.conversationIds.length === 0) {
    throw new ModerationContextQueryError("CASE_GRANT_SCOPE_DENIED", "Conversation-scoped grant is required for message retrieval.");
  }
  return grant;
}

function effectiveWindow(input: { readonly grant: ModerationCaseGrantRecord; readonly from: Date | null; readonly to: Date | null }): { readonly from: Date; readonly to: Date } {
  const from = input.from && input.from.getTime() > input.grant.messageFrom.getTime() ? input.from : input.grant.messageFrom;
  const to = input.to && input.to.getTime() < input.grant.messageTo.getTime() ? input.to : input.grant.messageTo;
  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || to.getTime() <= from.getTime()) {
    throw new ModerationContextQueryError("CASE_GRANT_TIME_WINDOW_INVALID", "Requested message window is outside the active case grant.");
  }
  return { from, to };
}

function isInsideGrantScope(input: {
  readonly message: ModerationContextMessageRecord;
  readonly grant: ModerationCaseGrantRecord;
  readonly conversationId: string;
  readonly now: Date;
}): boolean {
  if (input.message.conversationType !== input.grant.conversationType || input.message.conversationId !== input.conversationId) {
    return false;
  }
  const createdAt = input.message.createdAt.getTime();
  if (createdAt < input.grant.messageFrom.getTime() || createdAt > input.grant.messageTo.getTime()) {
    return false;
  }
  return createdAt >= retentionFloor(input.grant.conversationType, input.now).getTime();
}

function safeMessageDto(message: ModerationContextMessageRecord, now: Date): AdminCaseChatMessageDto {
  const mediaExpired = message.messageType === "media" && (!message.mediaExpiresAt || message.mediaExpiresAt.getTime() <= now.getTime());
  const previewText = mediaExpired ? null : message.previewText ?? safePreview(message.body ?? null);
  return {
    message_id: message.messageId,
    conversation_type: message.conversationType,
    conversation_id: message.conversationId,
    author_character_id: message.authorCharacterId,
    author_public_nickname: message.authorPublicNickname ?? null,
    message_type: message.messageType,
    body: message.messageType === "text" ? message.body ?? null : null,
    preview_text: previewText,
    media: message.messageType === "media" ? {
      media_type: message.mediaType ?? null,
      expired: mediaExpired,
      expires_at: message.mediaExpiresAt?.toISOString() ?? null
    } : null,
    created_at: message.createdAt.toISOString(),
    deleted_for_users: message.deletedForUsers === true
  };
}

function retentionFloor(conversationType: ConversationType, now: Date): Date {
  const days = conversationType === "whisper" ? 90 : 365;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

function normalizeLimit(limit: number | null): number {
  if (!Number.isFinite(limit ?? Number.NaN) || (limit ?? 0) <= 0) {
    return defaultModerationContextLimit;
  }
  return Math.min(Math.trunc(limit as number), maxModerationContextLimit);
}

function actorStillHasGrantRole(actor: SessionRbacContext, grantRole: ModerationCaseGrantRecord["actorRole"]): boolean {
  const roles = new Set(actor.roles);
  if (roles.has("super_admin")) {
    return true;
  }
  if (grantRole === "super_admin") {
    return false;
  }
  if (grantRole === "admin") {
    return roles.has("admin");
  }
  return roles.has("moderator") || roles.has("admin");
}

function requireContextActor(actor: SessionRbacContext | null): SessionRbacContext {
  if (!actor?.accountId) {
    throw new ModerationContextQueryError("AUTH_REQUIRED", "Authenticated session is required.");
  }
  return actor;
}

function safePreview(body: string | null): string | null {
  if (!body) {
    return null;
  }
  return body.length > 160 ? `${body.slice(0, 157)}...` : body;
}
