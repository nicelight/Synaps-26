import { requirePermission, type SessionRbacContext } from "../../../platform/rbac/index.js";

export type AdminChatSearchConversationType = "glade" | "whisper" | "district" | "congress";
export type AdminChatSearchReasonCode = "safety_investigation" | "user_support" | "abuse_prevention" | "legal_request" | "system_debug";

export const adminChatSearchAllowedReasons: readonly AdminChatSearchReasonCode[] = ["safety_investigation", "user_support", "abuse_prevention", "legal_request", "system_debug"];
export const adminChatSearchConversationTypes: readonly AdminChatSearchConversationType[] = ["glade", "whisper", "district", "congress"];
export const adminChatSearchMaxMatches = 20;
export const adminChatSearchContextLimit = 10;

export interface AdminChatSearchMessageRecord {
  readonly conversationType: AdminChatSearchConversationType;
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
  readonly retainedByHold?: boolean;
  readonly physicallyDeleted?: boolean;
  readonly verifiedLocation?: unknown;
  readonly displayLocation?: unknown;
  readonly telegramInitData?: unknown;
  readonly sessionToken?: unknown;
}

export interface AdminChatSearchRepository {
  readonly listMessages: (input: {
    readonly conversationTypes: readonly AdminChatSearchConversationType[];
    readonly from: Date | null;
    readonly to: Date | null;
  }) => readonly AdminChatSearchMessageRecord[] | Promise<readonly AdminChatSearchMessageRecord[]>;
}

export interface AdminChatSearchQuery {
  readonly reason_code?: string | null;
  readonly q?: string | null;
  readonly chat_type?: AdminChatSearchConversationType | readonly AdminChatSearchConversationType[] | null;
  readonly from?: Date | null;
  readonly to?: Date | null;
}

export interface AdminChatSearchMessageDto {
  readonly message_id: string;
  readonly conversation_type: AdminChatSearchConversationType;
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

export interface AdminChatSearchMatchDto {
  readonly match: AdminChatSearchMessageDto;
  readonly context_before: readonly AdminChatSearchMessageDto[];
  readonly context_after: readonly AdminChatSearchMessageDto[];
}

export interface AdminChatSearchResponse {
  readonly reason_code: AdminChatSearchReasonCode;
  readonly chat_types: readonly AdminChatSearchConversationType[];
  readonly matches: readonly AdminChatSearchMatchDto[];
  readonly totals: {
    readonly match_count: number;
    readonly context_count: number;
  };
}

export interface AdminChatSearchAuditEventDraft {
  readonly auditType: "admin.chat_search_performed";
  readonly actorAccountId: string;
  readonly actorCharacterId: string | null;
  readonly targetRef: "admin:chat-search";
  readonly payload: Record<string, unknown>;
  readonly occurredAt: string;
}

export interface AdminChatSearchResult {
  readonly response: AdminChatSearchResponse;
  readonly auditEventDrafts: readonly AdminChatSearchAuditEventDraft[];
}

export interface PreparedAdminChatSearchAccess {
  readonly reasonCode: AdminChatSearchReasonCode;
  readonly queryText: string;
  readonly conversationTypes: readonly AdminChatSearchConversationType[];
  readonly from: Date | null;
  readonly to: Date | null;
  readonly auditEventDrafts: readonly AdminChatSearchAuditEventDraft[];
}

export class AdminChatSearchError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "AdminChatSearchError";
  }
}

export async function searchAdminChatMessages(input: {
  readonly actor: SessionRbacContext | null;
  readonly query: AdminChatSearchQuery;
  readonly repository: AdminChatSearchRepository;
  readonly now: Date;
  readonly traceId?: string | null;
}): Promise<AdminChatSearchResult> {
  const prepared = prepareAdminChatSearchAccess(input);
  const response = await readPreparedAdminChatSearchMessages({ prepared, repository: input.repository, now: input.now });
  return {
    response,
    auditEventDrafts: [{
      ...prepared.auditEventDrafts[0],
      payload: {
        ...prepared.auditEventDrafts[0].payload,
        result_count: response.totals.match_count,
        context_count: response.totals.context_count
      }
    }]
  };
}

export function prepareAdminChatSearchAccess(input: {
  readonly actor: SessionRbacContext | null;
  readonly query: AdminChatSearchQuery;
  readonly now: Date;
  readonly traceId?: string | null;
}): PreparedAdminChatSearchAccess {
  requirePermission(input.actor, "admin.chat.search");
  const actor = requireSearchActor(input.actor);
  const reasonCode = normalizeReason(input.query.reason_code ?? null);
  const queryText = normalizeQuery(input.query.q ?? null);
  const conversationTypes = normalizeConversationTypes(input.query.chat_type ?? null);
  const window = normalizeWindow(input.query.from ?? null, input.query.to ?? null);
  const auditBase = createAdminChatSearchAuditDraft({
    actor,
    reasonCode,
    conversationTypes,
    from: window.from,
    to: window.to,
    traceId: input.traceId ?? null,
    resultCount: null,
    contextCount: null,
    occurredAt: input.now
  });

  return {
    reasonCode,
    queryText,
    conversationTypes,
    from: window.from,
    to: window.to,
    auditEventDrafts: [auditBase]
  };
}

export async function readPreparedAdminChatSearchMessages(input: {
  readonly prepared: PreparedAdminChatSearchAccess;
  readonly repository: AdminChatSearchRepository;
  readonly now: Date;
}): Promise<AdminChatSearchResponse> {
  const rawMessages = await input.repository.listMessages({ conversationTypes: input.prepared.conversationTypes, from: input.prepared.from, to: input.prepared.to });
  const retainedMessages = rawMessages
    .filter((message) => input.prepared.conversationTypes.includes(message.conversationType))
    .filter((message) => isInsideWindow(message, { from: input.prepared.from, to: input.prepared.to }))
    .filter((message) => isRetained(message, input.now))
    .sort(compareMessages);

  const lowerQuery = input.prepared.queryText.toLocaleLowerCase();
  const matches = retainedMessages
    .filter((message) => message.messageType === "text" && (message.body ?? "").toLocaleLowerCase().includes(lowerQuery))
    .slice(0, adminChatSearchMaxMatches)
    .map((message) => buildMatchDto(message, retainedMessages, input.now));
  const contextCount = matches.reduce((total, match) => total + match.context_before.length + match.context_after.length, 0);

  return {
    reason_code: input.prepared.reasonCode,
    chat_types: input.prepared.conversationTypes,
    matches,
    totals: { match_count: matches.length, context_count: contextCount }
  };
}

export function createInMemoryAdminChatSearchRepository(records: readonly AdminChatSearchMessageRecord[]): AdminChatSearchRepository {
  const messages = [...records];
  return {
    listMessages: ({ conversationTypes, from, to }) => messages
      .filter((message) => conversationTypes.includes(message.conversationType))
      .filter((message) => (!from || message.createdAt.getTime() >= from.getTime()) && (!to || message.createdAt.getTime() <= to.getTime()))
  };
}

function buildMatchDto(match: AdminChatSearchMessageRecord, retainedMessages: readonly AdminChatSearchMessageRecord[], now: Date): AdminChatSearchMatchDto {
  const sameConversation = retainedMessages.filter((message) => message.conversationType === match.conversationType && message.conversationId === match.conversationId);
  const matchIndex = sameConversation.findIndex((message) => message.messageId === match.messageId);
  const before = sameConversation.slice(Math.max(0, matchIndex - adminChatSearchContextLimit), matchIndex);
  const after = sameConversation.slice(matchIndex + 1, matchIndex + 1 + adminChatSearchContextLimit);
  return {
    match: safeMessageDto(match, now),
    context_before: before.map((message) => safeMessageDto(message, now)),
    context_after: after.map((message) => safeMessageDto(message, now))
  };
}

function safeMessageDto(message: AdminChatSearchMessageRecord, now: Date): AdminChatSearchMessageDto {
  const mediaExpired = message.messageType === "media" && (!message.mediaExpiresAt || message.mediaExpiresAt.getTime() <= now.getTime());
  return {
    message_id: message.messageId,
    conversation_type: message.conversationType,
    conversation_id: message.conversationId,
    author_character_id: message.authorCharacterId,
    author_public_nickname: message.authorPublicNickname ?? null,
    message_type: message.messageType,
    body: message.messageType === "text" ? message.body ?? null : null,
    preview_text: message.messageType === "text" ? message.previewText ?? safePreview(message.body ?? null) : null,
    media: message.messageType === "media" ? {
      media_type: message.mediaType ?? null,
      expired: mediaExpired,
      expires_at: message.mediaExpiresAt?.toISOString() ?? null
    } : null,
    created_at: message.createdAt.toISOString(),
    deleted_for_users: message.deletedForUsers === true
  };
}

function createAdminChatSearchAuditDraft(input: {
  readonly actor: SessionRbacContext;
  readonly reasonCode: AdminChatSearchReasonCode;
  readonly conversationTypes: readonly AdminChatSearchConversationType[];
  readonly from: Date | null;
  readonly to: Date | null;
  readonly traceId: string | null;
  readonly resultCount: number | null;
  readonly contextCount: number | null;
  readonly occurredAt: Date;
}): AdminChatSearchAuditEventDraft {
  return {
    auditType: "admin.chat_search_performed",
    actorAccountId: input.actor.accountId,
    actorCharacterId: input.actor.characterId ?? null,
    targetRef: "admin:chat-search",
    payload: {
      reason_code: input.reasonCode,
      chat_types: [...input.conversationTypes],
      result_count: input.resultCount,
      context_count: input.contextCount,
      from: input.from?.toISOString() ?? null,
      to: input.to?.toISOString() ?? null,
      trace_id: input.traceId
    },
    occurredAt: input.occurredAt.toISOString()
  };
}

function normalizeReason(reasonCode: string | null): AdminChatSearchReasonCode {
  if (adminChatSearchAllowedReasons.includes(reasonCode as AdminChatSearchReasonCode)) {
    return reasonCode as AdminChatSearchReasonCode;
  }
  throw new AdminChatSearchError("ADMIN_CHAT_SEARCH_REASON_INVALID", "Admin chat search reason is invalid.");
}

function normalizeQuery(query: string | null): string {
  const normalized = (query ?? "").trim();
  if (!normalized) {
    throw new AdminChatSearchError("ADMIN_CHAT_SEARCH_QUERY_REQUIRED", "Admin chat search query is required.");
  }
  return normalized;
}

function normalizeConversationTypes(chatType: AdminChatSearchQuery["chat_type"]): readonly AdminChatSearchConversationType[] {
  const requested = Array.isArray(chatType) ? chatType : chatType ? [chatType] : adminChatSearchConversationTypes;
  const normalized: AdminChatSearchConversationType[] = [];
  for (const value of requested) {
    if (!adminChatSearchConversationTypes.includes(value)) {
      throw new AdminChatSearchError("ADMIN_CHAT_SEARCH_CHAT_TYPE_INVALID", "Admin chat search chat type is invalid.");
    }
    if (!normalized.includes(value)) {
      normalized.push(value);
    }
  }
  return normalized.length > 0 ? normalized : adminChatSearchConversationTypes;
}

function normalizeWindow(from: Date | null, to: Date | null): { readonly from: Date | null; readonly to: Date | null } {
  if ((from && !Number.isFinite(from.getTime())) || (to && !Number.isFinite(to.getTime())) || (from && to && to.getTime() < from.getTime())) {
    throw new AdminChatSearchError("ADMIN_CHAT_SEARCH_TIME_WINDOW_INVALID", "Admin chat search time window is invalid.");
  }
  return { from, to };
}

function isInsideWindow(message: AdminChatSearchMessageRecord, window: { readonly from: Date | null; readonly to: Date | null }): boolean {
  return (!window.from || message.createdAt.getTime() >= window.from.getTime()) && (!window.to || message.createdAt.getTime() <= window.to.getTime());
}

function isRetained(message: AdminChatSearchMessageRecord, now: Date): boolean {
  if (message.physicallyDeleted) {
    return false;
  }
  if (message.retainedByHold) {
    return true;
  }
  return message.createdAt.getTime() >= retentionFloor(message.conversationType, now).getTime();
}

function retentionFloor(conversationType: AdminChatSearchConversationType, now: Date): Date {
  const days = conversationType === "whisper" ? 90 : 365;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

function compareMessages(left: AdminChatSearchMessageRecord, right: AdminChatSearchMessageRecord): number {
  const timeDiff = left.createdAt.getTime() - right.createdAt.getTime();
  return timeDiff !== 0 ? timeDiff : left.messageId.localeCompare(right.messageId);
}

function requireSearchActor(actor: SessionRbacContext | null): SessionRbacContext {
  if (!actor?.accountId) {
    throw new AdminChatSearchError("AUTH_REQUIRED", "Authenticated session is required.");
  }
  return actor;
}

function safePreview(body: string | null): string | null {
  if (!body) {
    return null;
  }
  return body.length > 160 ? `${body.slice(0, 157)}...` : body;
}
