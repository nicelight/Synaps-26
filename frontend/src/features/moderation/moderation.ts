export type ReportReasonCode = "harassment" | "spam" | "unsafe_behavior" | "underage_safety" | "other";
export type ReportStatus = "open" | "reviewing" | "resolved" | "rejected";

export interface CreateReportRequest {
  readonly operation_id: string;
  readonly report_id: string;
  readonly target_character_id: string;
  readonly reason_code: ReportReasonCode;
  readonly description: string;
  readonly conversation_type?: "glade" | "whisper" | "district" | "congress" | null;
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

export interface ModerationReportContract {
  readonly createReportEndpoint: "/api/v1/reports";
  readonly createBlockEndpoint: "/api/v1/blocks";
  readonly removeBlockEndpoint: "/api/v1/blocks/{blocked_character_id}";
  readonly requiresOperationId: true;
  readonly broadChatSearchEnabled: false;
  readonly breakGlassUiEnabled: false;
}

export interface ReportComposerState {
  readonly targetRequired: boolean;
  readonly descriptionRequired: boolean;
  readonly canSubmit: boolean;
  readonly reason: string | null;
  readonly contract: ModerationReportContract;
}

export function buildReportComposerState(input: {
  readonly targetCharacterId?: string | null;
  readonly description?: string | null;
}): ReportComposerState {
  const hasTarget = Boolean(input.targetCharacterId?.trim());
  const hasDescription = Boolean(input.description?.trim());
  return {
    targetRequired: !hasTarget,
    descriptionRequired: !hasDescription,
    canSubmit: hasTarget && hasDescription,
    reason: hasTarget && hasDescription ? null : "Report requires target and description.",
    contract: moderationReportContract
  };
}

export const moderationReportContract: ModerationReportContract = {
  createReportEndpoint: "/api/v1/reports",
  createBlockEndpoint: "/api/v1/blocks",
  removeBlockEndpoint: "/api/v1/blocks/{blocked_character_id}",
  requiresOperationId: true,
  broadChatSearchEnabled: false,
  breakGlassUiEnabled: false
} as const;
