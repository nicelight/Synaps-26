import { distanceMeters, type LocationSnapshot, type LocationState } from "../../map-presence/domain/location-decision.js";

export const gladeRadiusMeters = 50;
export const guardSlotsAfterLeader = 5;

export type GladeParticipantRole = "leader" | "guard" | "member";
export type GladeParticipantState = "active" | "left" | "removed";
export type GladeLocationEvidenceKind = "verified" | "explicit" | "display";

export interface GladeLocationEvidence {
  readonly evidenceKind: GladeLocationEvidenceKind;
  readonly location: LocationSnapshot;
  readonly locationState?: LocationState;
  readonly canAuthorizeExactActions?: boolean;
}

export interface GladeParticipant {
  readonly characterId: string;
  readonly joinedOrder: number;
  readonly role: GladeParticipantRole;
  readonly state: GladeParticipantState;
  readonly retainedAccess: boolean;
  readonly locationEvidence?: GladeLocationEvidence | null;
}

export interface GladeVisibilityDecision {
  readonly canRead: boolean;
  readonly reason: "participant_retained_access" | "participant_active_access" | "inside_participant_glade" | "outside_glade" | "invalid_location_evidence";
  readonly matchedParticipantId: string | null;
  readonly distanceMeters: number | null;
}

export class GladeChatDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "GladeChatDomainError";
  }
}

export function assignGladeParticipantRole(joinedOrder: number): GladeParticipantRole {
  if (!Number.isInteger(joinedOrder) || joinedOrder < 0) {
    throw new GladeChatDomainError("GLADE_JOIN_ORDER_INVALID", "Participant join order must be a non-negative integer.");
  }
  if (joinedOrder === 0) {
    return "leader";
  }
  return joinedOrder <= guardSlotsAfterLeader ? "guard" : "member";
}

export function createGladeParticipant(input: {
  readonly characterId: string;
  readonly joinedOrder: number;
  readonly state?: GladeParticipantState;
  readonly retainedAccess?: boolean;
  readonly locationEvidence?: GladeLocationEvidence | null;
}): GladeParticipant {
  assertCharacterId(input.characterId);
  return {
    characterId: input.characterId,
    joinedOrder: input.joinedOrder,
    role: assignGladeParticipantRole(input.joinedOrder),
    state: input.state ?? "active",
    retainedAccess: input.retainedAccess ?? true,
    locationEvidence: input.locationEvidence ?? null
  };
}

export function canReadGladeChat(input: {
  readonly viewerCharacterId: string;
  readonly viewerLocationEvidence?: GladeLocationEvidence | null;
  readonly participants: readonly GladeParticipant[];
  readonly radiusMeters?: number;
}): GladeVisibilityDecision {
  assertCharacterId(input.viewerCharacterId);
  const participant = input.participants.find((candidate) => candidate.characterId === input.viewerCharacterId);
  if (participant && hasParticipantReadAccess(participant)) {
    return {
      canRead: true,
      reason: participant.state === "active" ? "participant_active_access" : "participant_retained_access",
      matchedParticipantId: participant.characterId,
      distanceMeters: null
    };
  }

  const viewerLocation = exactLocationFromEvidence(input.viewerLocationEvidence ?? null);
  if (!viewerLocation) {
    return {
      canRead: false,
      reason: "invalid_location_evidence",
      matchedParticipantId: null,
      distanceMeters: null
    };
  }

  const nearest = nearestActiveParticipantGlade(viewerLocation, input.participants);
  if (!nearest) {
    return {
      canRead: false,
      reason: "outside_glade",
      matchedParticipantId: null,
      distanceMeters: null
    };
  }

  const radius = input.radiusMeters ?? gladeRadiusMeters;
  return {
    canRead: nearest.distanceMeters <= radius,
    reason: nearest.distanceMeters <= radius ? "inside_participant_glade" : "outside_glade",
    matchedParticipantId: nearest.distanceMeters <= radius ? nearest.participant.characterId : null,
    distanceMeters: nearest.distanceMeters
  };
}

export function activeParticipantGladeCenters(
  participants: readonly GladeParticipant[]
): readonly { readonly characterId: string; readonly location: LocationSnapshot }[] {
  return participants.flatMap((participant) => {
    if (participant.state !== "active") {
      return [];
    }
    const location = exactLocationFromEvidence(participant.locationEvidence ?? null);
    return location ? [{ characterId: participant.characterId, location }] : [];
  });
}

export function hasParticipantReadAccess(participant: GladeParticipant): boolean {
  return participant.state !== "removed" || participant.retainedAccess;
}

export function exactLocationFromEvidence(evidence: GladeLocationEvidence | null): LocationSnapshot | null {
  if (!evidence || evidence.evidenceKind === "display") {
    return null;
  }
  assertLocationSnapshot(evidence.location);
  if (evidence.locationState !== "clean") {
    return null;
  }
  if (evidence.canAuthorizeExactActions !== true) {
    return null;
  }
  return evidence.location;
}

function nearestActiveParticipantGlade(
  viewerLocation: LocationSnapshot,
  participants: readonly GladeParticipant[]
): { readonly participant: GladeParticipant; readonly distanceMeters: number } | null {
  let nearest: { readonly participant: GladeParticipant; readonly distanceMeters: number } | null = null;
  for (const participant of participants) {
    if (participant.state !== "active") {
      continue;
    }
    const participantLocation = exactLocationFromEvidence(participant.locationEvidence ?? null);
    if (!participantLocation) {
      continue;
    }
    const distance = distanceMeters(viewerLocation.point, participantLocation.point);
    if (!nearest || distance < nearest.distanceMeters) {
      nearest = { participant, distanceMeters: distance };
    }
  }
  return nearest;
}

function assertCharacterId(characterId: string): void {
  if (!characterId) {
    throw new GladeChatDomainError("GLADE_CHARACTER_ID_REQUIRED", "Character id is required.");
  }
}

function assertLocationSnapshot(snapshot: LocationSnapshot): void {
  if (!Number.isFinite(snapshot.point.latitude) || snapshot.point.latitude < -90 || snapshot.point.latitude > 90) {
    throw new GladeChatDomainError("GLADE_LOCATION_LATITUDE_INVALID", "Location latitude must be between -90 and 90.");
  }
  if (!Number.isFinite(snapshot.point.longitude) || snapshot.point.longitude < -180 || snapshot.point.longitude > 180) {
    throw new GladeChatDomainError("GLADE_LOCATION_LONGITUDE_INVALID", "Location longitude must be between -180 and 180.");
  }
  if (!Number.isFinite(snapshot.capturedAt.getTime())) {
    throw new GladeChatDomainError("GLADE_LOCATION_TIMESTAMP_INVALID", "Location timestamp must be valid.");
  }
  if (!Number.isFinite(snapshot.accuracyMeters) || snapshot.accuracyMeters < 0) {
    throw new GladeChatDomainError("GLADE_LOCATION_ACCURACY_INVALID", "Location accuracy must be a non-negative number.");
  }
}
