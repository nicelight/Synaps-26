import {
  exactLocationFromEvidence,
  gladeRadiusMeters,
  type GladeLocationEvidence
} from "../../glade-chat/domain/glade-visibility.js";
import { distanceMeters } from "../../map-presence/domain/location-decision.js";

export const whisperParticipantCount = 2;

export type WhisperState = "active" | "ended";

export interface WhisperChatSummary {
  readonly whisperId: string;
  readonly participantCharacterIds: readonly [string, string];
  readonly state: WhisperState;
}

export interface WhisperStartDecision {
  readonly canStart: boolean;
  readonly reason: "eligible" | "target_not_in_glade" | "already_active" | "public_glade_chat_active";
  readonly distanceMeters: number | null;
}

export class WhisperChatDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "WhisperChatDomainError";
  }
}

export function createWhisperChatSummary(input: {
  readonly whisperId: string;
  readonly requesterCharacterId: string;
  readonly targetCharacterId: string;
  readonly state?: WhisperState;
}): WhisperChatSummary {
  assertWhisperId(input.whisperId);
  assertDistinctParticipants(input.requesterCharacterId, input.targetCharacterId);
  return {
    whisperId: input.whisperId,
    participantCharacterIds: [input.requesterCharacterId, input.targetCharacterId],
    state: input.state ?? "active"
  };
}

export function decideWhisperStart(input: {
  readonly requesterCharacterId: string;
  readonly targetCharacterId: string;
  readonly requesterLocationEvidence: GladeLocationEvidence;
  readonly targetLocationEvidence: GladeLocationEvidence;
  readonly requesterHasActiveWhisper?: boolean;
  readonly targetHasActiveWhisper?: boolean;
  readonly requesterInPublicGladeChat?: boolean;
  readonly targetInPublicGladeChat?: boolean;
  readonly radiusMeters?: number;
}): WhisperStartDecision {
  assertDistinctParticipants(input.requesterCharacterId, input.targetCharacterId);

  if (input.requesterHasActiveWhisper || input.targetHasActiveWhisper) {
    return { canStart: false, reason: "already_active", distanceMeters: null };
  }
  if (input.requesterInPublicGladeChat || input.targetInPublicGladeChat) {
    return { canStart: false, reason: "public_glade_chat_active", distanceMeters: null };
  }

  const requesterLocation = exactLocationFromEvidence(input.requesterLocationEvidence);
  const targetLocation = exactLocationFromEvidence(input.targetLocationEvidence);
  if (!requesterLocation || !targetLocation) {
    return { canStart: false, reason: "target_not_in_glade", distanceMeters: null };
  }

  const distance = distanceMeters(requesterLocation.point, targetLocation.point);
  const radius = input.radiusMeters ?? gladeRadiusMeters;
  return {
    canStart: distance <= radius,
    reason: distance <= radius ? "eligible" : "target_not_in_glade",
    distanceMeters: distance
  };
}

export function canAccessWhisperContent(input: {
  readonly viewerCharacterId: string;
  readonly whisper: WhisperChatSummary;
}): boolean {
  assertCharacterId(input.viewerCharacterId, "WHISPER_VIEWER_REQUIRED");
  return input.whisper.participantCharacterIds.includes(input.viewerCharacterId);
}

export function assertWhisperStartAllowed(decision: WhisperStartDecision): void {
  if (decision.canStart) {
    return;
  }
  if (decision.reason === "already_active") {
    throw new WhisperChatDomainError("WHISPER_ALREADY_ACTIVE", "A participant already has an active whisper.");
  }
  if (decision.reason === "public_glade_chat_active") {
    throw new WhisperChatDomainError("WHISPER_PUBLIC_GLADE_CHAT_ACTIVE", "A participant is already in public glade chat.");
  }
  throw new WhisperChatDomainError("WHISPER_TARGET_NOT_IN_GLADE", "Target must be inside whisper glade proximity.");
}

function assertDistinctParticipants(requesterCharacterId: string, targetCharacterId: string): void {
  assertCharacterId(requesterCharacterId, "WHISPER_REQUESTER_REQUIRED");
  assertCharacterId(targetCharacterId, "WHISPER_TARGET_REQUIRED");
  if (requesterCharacterId === targetCharacterId) {
    throw new WhisperChatDomainError("WHISPER_PARTICIPANTS_NOT_DISTINCT", "Whisper requires two distinct characters.");
  }
}

function assertWhisperId(whisperId: string): void {
  if (!whisperId) {
    throw new WhisperChatDomainError("WHISPER_ID_REQUIRED", "Whisper id is required.");
  }
}

function assertCharacterId(characterId: string, code: string): void {
  if (!characterId) {
    throw new WhisperChatDomainError(code, "Character id is required.");
  }
}
