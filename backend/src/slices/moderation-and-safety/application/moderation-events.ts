import {
  assertOutboxEventDraftMatchesContract,
  type EventPayloadContract,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../../../platform/outbox/index.js";
import type { CharacterBlockRecord, ModerationCaseGrantRecord, ReportRecord } from "../domain/moderation.js";

export const moderationOwningSlice = "moderation-and-safety";

const reportAllowedFields = ["report_id", "reporter_character_id", "target_character_id", "status", "reason_code", "case_grant_id", "revision", "occurred_at"] as const;
const characterAllowedFields = ["character_id", "blocker_character_id", "blocked_character_id", "block_status", "revision", "occurred_at"] as const;
const moderationForbiddenFields = ["description", "body", "private_chat_body", "internal_moderation_notes", "verified_location", "initData", "accessToken"] as const;

export const reportCreatedPayloadContract: EventPayloadContract = {
  eventType: "report.created",
  owningSlice: moderationOwningSlice,
  eventGroup: "report.*",
  allowedPayloadFields: reportAllowedFields,
  forbiddenPayloadFieldNames: moderationForbiddenFields,
  topicKeyPattern: /^report:[A-Za-z0-9_-]+$/
} as const;

export const reportStatusUpdatedPayloadContract: EventPayloadContract = {
  ...reportCreatedPayloadContract,
  eventType: "report.status_updated"
} as const;

export const characterBlockedPayloadContract: EventPayloadContract = {
  eventType: "character.blocked",
  owningSlice: moderationOwningSlice,
  eventGroup: "character.*",
  allowedPayloadFields: characterAllowedFields,
  forbiddenPayloadFieldNames: moderationForbiddenFields,
  topicKeyPattern: /^character:[A-Za-z0-9_-]+:self$/
} as const;

export const characterUnblockedPayloadContract: EventPayloadContract = {
  ...characterBlockedPayloadContract,
  eventType: "character.unblocked"
} as const;

export type ModerationOutboxDraft = OutboxEventDraft;

export interface AuditEventDraft {
  readonly auditType: "report.created" | "report.status_updated" | "character.blocked" | "character.unblocked" | "moderation.case_grant.created" | "moderation.context_viewed";
  readonly actorAccountId: string;
  readonly actorCharacterId: string | null;
  readonly targetRef: string;
  readonly payload: Record<string, unknown>;
  readonly occurredAt: string;
}

export function createReportCreatedOutboxDraft(input: { readonly report: ReportRecord; readonly revision: string; readonly occurredAt: Date }): ModerationOutboxDraft {
  return assertModerationOutboxDraft({
    eventType: "report.created",
    eventGroup: "report.*",
    topicKey: `report:${input.report.reportId}`,
    payload: reportPayload(input.report, input.revision, input.occurredAt)
  }, reportCreatedPayloadContract);
}

export function createReportStatusUpdatedOutboxDraft(input: { readonly report: ReportRecord; readonly revision: string; readonly occurredAt: Date }): ModerationOutboxDraft {
  return assertModerationOutboxDraft({
    eventType: "report.status_updated",
    eventGroup: "report.*",
    topicKey: `report:${input.report.reportId}`,
    payload: reportPayload(input.report, input.revision, input.occurredAt)
  }, reportStatusUpdatedPayloadContract);
}

export function createCharacterBlockedOutboxDraft(input: { readonly block: CharacterBlockRecord; readonly revision: string; readonly occurredAt: Date }): ModerationOutboxDraft {
  return assertModerationOutboxDraft({
    eventType: "character.blocked",
    eventGroup: "character.*",
    topicKey: `character:${input.block.blockerCharacterId}:self`,
    payload: blockPayload(input.block, "blocked", input.revision, input.occurredAt)
  }, characterBlockedPayloadContract);
}

export function createCharacterUnblockedOutboxDraft(input: { readonly block: CharacterBlockRecord; readonly revision: string; readonly occurredAt: Date }): ModerationOutboxDraft {
  return assertModerationOutboxDraft({
    eventType: "character.unblocked",
    eventGroup: "character.*",
    topicKey: `character:${input.block.blockerCharacterId}:self`,
    payload: blockPayload(input.block, "unblocked", input.revision, input.occurredAt)
  }, characterUnblockedPayloadContract);
}

export function createModerationAuditDraft(input: {
  readonly auditType: AuditEventDraft["auditType"];
  readonly actorAccountId: string;
  readonly actorCharacterId?: string | null;
  readonly targetRef: string;
  readonly payload: Record<string, unknown>;
  readonly occurredAt: Date;
}): AuditEventDraft {
  return {
    auditType: input.auditType,
    actorAccountId: input.actorAccountId,
    actorCharacterId: input.actorCharacterId ?? null,
    targetRef: input.targetRef,
    payload: input.payload,
    occurredAt: input.occurredAt.toISOString()
  };
}

export function assertReportCreatedPayload(payload: OutboxEventPayload): void {
  assertModerationOutboxDraft({ eventType: "report.created", eventGroup: "report.*", topicKey: "report:contract-check", payload }, reportCreatedPayloadContract);
}

export function assertCharacterBlockedPayload(payload: OutboxEventPayload): void {
  assertModerationOutboxDraft({ eventType: "character.blocked", eventGroup: "character.*", topicKey: "character:contract-check:self", payload }, characterBlockedPayloadContract);
}

export function assertModerationAuditPayloadSafe(payload: unknown): void {
  assertOutboxEventDraftMatchesContract({
    eventType: "report.created",
    owningSlice: moderationOwningSlice,
    eventGroup: "report.*",
    topicKey: "report:audit-check",
    payload: payload as OutboxEventPayload,
    producerSource: "moderation-and-safety.audit"
  }, { ...reportCreatedPayloadContract, allowedPayloadFields: Object.keys(payload as Record<string, unknown>) });
}

export function canReceiveReportTopic(input: {
  readonly topicKey: string;
  readonly subscriberCharacterId?: string | null;
  readonly subscriberAccountId?: string | null;
  readonly reporterCharacterId: string;
  readonly hasReportReviewPermission: boolean;
  readonly activeGrantId?: string | null;
}): boolean {
  if (!reportCreatedPayloadContract.topicKeyPattern.test(input.topicKey)) {
    return false;
  }
  if (input.subscriberCharacterId === input.reporterCharacterId) {
    return true;
  }
  return Boolean(input.subscriberAccountId && input.hasReportReviewPermission && input.activeGrantId);
}

function reportPayload(report: ReportRecord, revision: string, occurredAt: Date): OutboxEventPayload {
  return {
    report_id: report.reportId,
    reporter_character_id: report.reporterCharacterId,
    target_character_id: report.targetCharacterId,
    status: report.status,
    reason_code: report.reasonCode,
    revision,
    occurred_at: occurredAt.toISOString()
  };
}

function blockPayload(block: CharacterBlockRecord, status: "blocked" | "unblocked", revision: string, occurredAt: Date): OutboxEventPayload {
  return {
    character_id: block.blockerCharacterId,
    blocker_character_id: block.blockerCharacterId,
    blocked_character_id: block.blockedCharacterId,
    block_status: status,
    revision,
    occurred_at: occurredAt.toISOString()
  };
}

function assertModerationOutboxDraft(
  input: { readonly eventType: string; readonly eventGroup: string; readonly topicKey: string; readonly payload: OutboxEventPayload },
  contract: EventPayloadContract
): ModerationOutboxDraft {
  const draft = {
    eventType: input.eventType,
    owningSlice: moderationOwningSlice,
    eventGroup: input.eventGroup,
    topicKey: input.topicKey,
    payload: input.payload,
    producerSource: "moderation-and-safety.application"
  } as const;
  assertOutboxEventDraftMatchesContract(draft, contract);
  return draft;
}

export function auditGrantPayload(grant: ModerationCaseGrantRecord): Record<string, unknown> {
  return {
    report_id: grant.reportId,
    grant_id: grant.grantId,
    grant_type: grant.grantType,
    reason_code: grant.reasonCode,
    conversation_type: grant.conversationType,
    conversation_count: grant.conversationIds.length,
    participant_count: grant.participantIds.length,
    message_from: grant.messageFrom.toISOString(),
    message_to: grant.messageTo.toISOString(),
    expires_at: grant.expiresAt.toISOString()
  };
}
