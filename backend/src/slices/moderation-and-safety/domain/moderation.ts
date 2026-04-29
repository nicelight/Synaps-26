export type ReportStatus = "open" | "reviewing" | "resolved" | "rejected";
export type ReportReasonCode = "harassment" | "spam" | "unsafe_behavior" | "underage_safety" | "other";
export type ConversationType = "glade" | "whisper" | "district" | "congress";
export type CaseGrantType = "report_context" | "compliance_export";
export type CaseGrantRole = "moderator" | "admin" | "super_admin";

export interface ReportRecord {
  readonly reportId: string;
  readonly reporterCharacterId: string;
  readonly targetCharacterId: string;
  readonly reasonCode: ReportReasonCode;
  readonly description: string;
  readonly status: ReportStatus;
  readonly conversationType: ConversationType | null;
  readonly conversationId: string | null;
  readonly messageId: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface CharacterBlockRecord {
  readonly blockerCharacterId: string;
  readonly blockedCharacterId: string;
  readonly state: "active" | "removed";
  readonly createdAt: Date;
  readonly removedAt: Date | null;
}

export interface CharacterBlockVisibilityDecision {
  readonly isBlockedByViewer: boolean;
  readonly hasBlockedViewer: boolean;
  readonly sharesConversationWithViewer: boolean;
  readonly isHiddenFromViewerMap: boolean;
}

export interface ModerationCaseGrantRecord {
  readonly grantId: string;
  readonly reportId: string;
  readonly actorAccountId: string;
  readonly actorRole: CaseGrantRole;
  readonly grantType: CaseGrantType;
  readonly reasonCode: string;
  readonly conversationType: ConversationType;
  readonly conversationIds: readonly string[];
  readonly participantIds: readonly string[];
  readonly messageFrom: Date;
  readonly messageTo: Date;
  readonly expiresAt: Date;
  readonly createdAt: Date;
}

export class ModerationDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "ModerationDomainError";
  }
}

export function createReport(input: {
  readonly reportId: string;
  readonly reporterCharacterId: string;
  readonly targetCharacterId?: string | null;
  readonly reasonCode: ReportReasonCode;
  readonly description?: string | null;
  readonly conversationType?: ConversationType | null;
  readonly conversationId?: string | null;
  readonly messageId?: string | null;
  readonly now: Date;
}): ReportRecord {
  const description = (input.description ?? "").trim();
  const targetCharacterId = (input.targetCharacterId ?? "").trim();
  if (!description) {
    throw new ModerationDomainError("REPORT_DESCRIPTION_REQUIRED", "Report description is required.");
  }
  if (!targetCharacterId) {
    throw new ModerationDomainError("REPORT_TARGET_REQUIRED", "Report target is required.");
  }
  if (targetCharacterId === input.reporterCharacterId) {
    throw new ModerationDomainError("REPORT_TARGET_SELF_FORBIDDEN", "Reporter cannot report self as target.");
  }
  return {
    reportId: input.reportId,
    reporterCharacterId: input.reporterCharacterId,
    targetCharacterId,
    reasonCode: input.reasonCode,
    description,
    status: "open",
    conversationType: input.conversationType ?? null,
    conversationId: input.conversationId ?? null,
    messageId: input.messageId ?? null,
    createdAt: new Date(input.now.getTime()),
    updatedAt: new Date(input.now.getTime())
  };
}

export function createCharacterBlock(input: {
  readonly blockerCharacterId: string;
  readonly blockedCharacterId: string;
  readonly now: Date;
}): CharacterBlockRecord {
  if (input.blockerCharacterId === input.blockedCharacterId) {
    throw new ModerationDomainError("BLOCK_SELF_FORBIDDEN", "Character cannot block self.");
  }
  return {
    blockerCharacterId: input.blockerCharacterId,
    blockedCharacterId: input.blockedCharacterId,
    state: "active",
    createdAt: new Date(input.now.getTime()),
    removedAt: null
  };
}

export function removeCharacterBlock(input: {
  readonly existing: CharacterBlockRecord | null;
  readonly blockerCharacterId: string;
  readonly blockedCharacterId: string;
  readonly now: Date;
}): CharacterBlockRecord {
  if (input.blockerCharacterId === input.blockedCharacterId) {
    throw new ModerationDomainError("BLOCK_SELF_FORBIDDEN", "Character cannot unblock self.");
  }
  return {
    blockerCharacterId: input.blockerCharacterId,
    blockedCharacterId: input.blockedCharacterId,
    state: "removed",
    createdAt: input.existing?.createdAt ?? new Date(input.now.getTime()),
    removedAt: new Date(input.now.getTime())
  };
}

export function decideCharacterBlockVisibility(input: {
  readonly viewerCharacterId: string;
  readonly candidateCharacterId: string;
  readonly blocks: readonly CharacterBlockRecord[];
  readonly sharedConversationCharacterIds?: readonly string[];
}): CharacterBlockVisibilityDecision {
  const activeBlocks = input.blocks.filter((block) => block.state === "active");
  const isBlockedByViewer = activeBlocks.some(
    (block) => block.blockerCharacterId === input.viewerCharacterId && block.blockedCharacterId === input.candidateCharacterId
  );
  const hasBlockedViewer = activeBlocks.some(
    (block) => block.blockerCharacterId === input.candidateCharacterId && block.blockedCharacterId === input.viewerCharacterId
  );
  const sharesConversationWithViewer = new Set(input.sharedConversationCharacterIds ?? []).has(input.candidateCharacterId);
  return {
    isBlockedByViewer,
    hasBlockedViewer,
    sharesConversationWithViewer,
    isHiddenFromViewerMap: (isBlockedByViewer || hasBlockedViewer) && !sharesConversationWithViewer
  };
}

export function updateReportStatus(input: {
  readonly report: ReportRecord;
  readonly status: ReportStatus;
  readonly now: Date;
}): ReportRecord {
  return {
    ...input.report,
    status: input.status,
    updatedAt: new Date(input.now.getTime())
  };
}

export function createReportContextGrant(input: {
  readonly grantId: string;
  readonly report: ReportRecord;
  readonly actorAccountId: string;
  readonly actorRole: CaseGrantRole;
  readonly reasonCode: string;
  readonly conversationType: ConversationType;
  readonly conversationIds: readonly string[];
  readonly participantIds: readonly string[];
  readonly messageFrom: Date;
  readonly messageTo: Date;
  readonly now: Date;
  readonly expiresAt?: Date;
}): ModerationCaseGrantRecord {
  if (input.report.status !== "open" && input.report.status !== "reviewing") {
    throw new ModerationDomainError("REPORT_NOT_OPEN", "Report context grant requires an open report.");
  }
  const conversationIds = uniqueNonEmpty(input.conversationIds);
  const participantIds = uniqueNonEmpty(input.participantIds);
  if (conversationIds.length === 0 && participantIds.length === 0) {
    throw new ModerationDomainError("CASE_GRANT_SCOPE_REQUIRED", "Case grant scope cannot be empty.");
  }
  validateReportContextScope({
    report: input.report,
    conversationType: input.conversationType,
    conversationIds,
    participantIds
  });
  if (input.messageTo.getTime() <= input.messageFrom.getTime()) {
    throw new ModerationDomainError("CASE_GRANT_TIME_WINDOW_INVALID", "Case grant time window is invalid.");
  }
  const maxExpiresAt = new Date(input.now.getTime() + 24 * 60 * 60 * 1000);
  const expiresAt = input.expiresAt && input.expiresAt.getTime() < maxExpiresAt.getTime() ? input.expiresAt : maxExpiresAt;
  return {
    grantId: input.grantId,
    reportId: input.report.reportId,
    actorAccountId: input.actorAccountId,
    actorRole: input.actorRole,
    grantType: "report_context",
    reasonCode: input.reasonCode,
    conversationType: input.conversationType,
    conversationIds,
    participantIds,
    messageFrom: new Date(input.messageFrom.getTime()),
    messageTo: new Date(input.messageTo.getTime()),
    expiresAt,
    createdAt: new Date(input.now.getTime())
  };
}

function validateReportContextScope(input: {
  readonly report: ReportRecord;
  readonly conversationType: ConversationType;
  readonly conversationIds: readonly string[];
  readonly participantIds: readonly string[];
}): void {
  if (input.conversationIds.length > 0) {
    if (!input.report.conversationId || input.conversationIds.some((conversationId) => conversationId !== input.report.conversationId)) {
      throw new ModerationDomainError("CASE_GRANT_SCOPE_OUT_OF_CASE", "Case grant conversation scope must match the report evidence.");
    }
    if (input.report.conversationType !== input.conversationType) {
      throw new ModerationDomainError("CASE_GRANT_SCOPE_OUT_OF_CASE", "Case grant conversation type must match the report evidence.");
    }
  }
  const allowedParticipants = new Set([input.report.reporterCharacterId, input.report.targetCharacterId]);
  if (input.participantIds.some((participantId) => !allowedParticipants.has(participantId))) {
    throw new ModerationDomainError("CASE_GRANT_SCOPE_OUT_OF_CASE", "Case grant participants must belong to the report case.");
  }
}

function uniqueNonEmpty(values: readonly string[]): readonly string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}
