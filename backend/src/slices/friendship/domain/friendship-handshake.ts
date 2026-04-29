import type { FriendshipProgressDecision } from "./friendship-progress.js";

export const friendshipHandshakeMaxDistanceMeters = 5;
export const friendshipHandshakeEvidenceFreshnessMs = 10_000;
export const friendshipHandshakeCounterpartWindowMs = 5_000;
export const friendshipHandshakeRequestExpiryMs = 10_000;

export type FriendshipHandshakeState = "waiting_counterpart" | "established" | "expired";

export interface FriendshipHandshakeLocationEvidence {
  readonly evidenceKind: "verified_location";
  readonly locationState: "clean" | "suspicious" | "stale" | "denied";
  readonly canAuthorizeExactActions: boolean;
  readonly point: {
    readonly latitude: number;
    readonly longitude: number;
  };
  readonly capturedAt: Date;
  readonly accuracyMeters: number;
}

export interface FriendshipHandshakeConfirmation {
  readonly characterId: string;
  readonly confirmedAt: Date;
  readonly evidence: FriendshipHandshakeLocationEvidence;
}

export interface FriendshipHandshakeRequestRecord {
  readonly requestId: string;
  readonly firstCharacterId: string;
  readonly secondCharacterId: string;
  readonly chatId: string;
  readonly state: FriendshipHandshakeState;
  readonly requestedByCharacterId: string;
  readonly firstConfirmedAt: Date | null;
  readonly secondConfirmedAt: Date | null;
  readonly firstEvidence: FriendshipHandshakeLocationEvidence | null;
  readonly secondEvidence: FriendshipHandshakeLocationEvidence | null;
  readonly counterpartConfirmBefore: Date;
  readonly expiresAt: Date;
  readonly establishedAt: Date | null;
  readonly friendshipId: string | null;
}

export interface FriendshipHandshakeDecision {
  readonly state: FriendshipHandshakeState;
  readonly request: FriendshipHandshakeRequestRecord;
  readonly friendshipEstablished: boolean;
  readonly friendshipId: string | null;
  readonly actionRequiredByCharacterId: string | null;
}

export class FriendshipHandshakeDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FriendshipHandshakeDomainError";
  }
}

export function confirmFriendshipHandshake(input: {
  readonly requestId: string;
  readonly actorCharacterId: string;
  readonly counterpartCharacterId: string;
  readonly progress: FriendshipProgressDecision;
  readonly existingRequest?: FriendshipHandshakeRequestRecord | null;
  readonly evidence: FriendshipHandshakeLocationEvidence;
  readonly now: Date;
  readonly friendshipId?: string | null;
}): FriendshipHandshakeDecision {
  assertOpaqueId(input.requestId, "FRIENDSHIP_REQUEST_ID_REQUIRED", "Friendship request id is required.");
  assertOpaqueId(input.actorCharacterId, "FRIENDSHIP_ACTOR_REQUIRED", "Actor character id is required.");
  assertOpaqueId(input.counterpartCharacterId, "FRIENDSHIP_COUNTERPART_REQUIRED", "Counterpart character id is required.");
  if (input.actorCharacterId === input.counterpartCharacterId) {
    throw new FriendshipHandshakeDomainError("FRIENDSHIP_PAIR_INVALID", "Friendship handshake requires two different characters.");
  }
  assertValidDate(input.now, "FRIENDSHIP_CONFIRMATION_TIME_INVALID", "Confirmation time must be valid.");
  assertProgressUnlocked(input.progress, input.actorCharacterId, input.counterpartCharacterId);
  assertFreshVerifiedEvidence(input.evidence, input.now);

  if (!input.existingRequest) {
    const request = createWaitingRequest(input);
    return {
      state: "waiting_counterpart",
      request,
      friendshipEstablished: false,
      friendshipId: null,
      actionRequiredByCharacterId: input.counterpartCharacterId
    };
  }

  const existing = input.existingRequest;
  assertRequestMatchesPair(existing, input.actorCharacterId, input.counterpartCharacterId, input.progress.eligibleChatId);
  if (existing.state === "established") {
    return {
      state: "established",
      request: existing,
      friendshipEstablished: true,
      friendshipId: existing.friendshipId,
      actionRequiredByCharacterId: null
    };
  }
  if (existing.state === "expired" || input.now.getTime() > existing.expiresAt.getTime()) {
    throw new FriendshipHandshakeDomainError("FRIENDSHIP_REQUEST_EXPIRED", "Friendship request expired.");
  }
  if (input.now.getTime() > existing.counterpartConfirmBefore.getTime()) {
    throw new FriendshipHandshakeDomainError("FRIENDSHIP_CONFIRMATION_WINDOW_EXPIRED", "Friendship confirmation window expired.");
  }

  const existingActorConfirmation = confirmationFor(existing, input.actorCharacterId);
  if (existingActorConfirmation) {
    return {
      state: existing.state,
      request: existing,
      friendshipEstablished: false,
      friendshipId: existing.friendshipId,
      actionRequiredByCharacterId: otherCharacterId(existing, input.actorCharacterId)
    };
  }

  const firstConfirmation = confirmationFor(existing, existing.firstCharacterId);
  const secondConfirmation = confirmationFor(existing, existing.secondCharacterId);
  const nextFirst = input.actorCharacterId === existing.firstCharacterId
    ? { characterId: input.actorCharacterId, confirmedAt: input.now, evidence: input.evidence }
    : firstConfirmation;
  const nextSecond = input.actorCharacterId === existing.secondCharacterId
    ? { characterId: input.actorCharacterId, confirmedAt: input.now, evidence: input.evidence }
    : secondConfirmation;

  if (!nextFirst || !nextSecond) {
    throw new FriendshipHandshakeDomainError("FRIENDSHIP_CONFIRMATION_MISSING", "Both confirmations are required.");
  }
  assertHandshakeDistance(nextFirst.evidence, nextSecond.evidence);

  const friendshipId = input.friendshipId ?? deterministicFriendshipId(existing.firstCharacterId, existing.secondCharacterId);
  const request: FriendshipHandshakeRequestRecord = {
    ...existing,
    state: "established",
    firstConfirmedAt: nextFirst.confirmedAt,
    secondConfirmedAt: nextSecond.confirmedAt,
    firstEvidence: nextFirst.evidence,
    secondEvidence: nextSecond.evidence,
    establishedAt: input.now,
    friendshipId
  };
  return {
    state: "established",
    request,
    friendshipEstablished: true,
    friendshipId,
    actionRequiredByCharacterId: null
  };
}

export function expireFriendshipHandshakeRequest(input: {
  readonly request: FriendshipHandshakeRequestRecord;
  readonly now: Date;
}): FriendshipHandshakeRequestRecord {
  assertValidDate(input.now, "FRIENDSHIP_CONFIRMATION_TIME_INVALID", "Confirmation time must be valid.");
  if (input.request.state !== "waiting_counterpart") {
    return input.request;
  }
  if (input.now.getTime() <= input.request.expiresAt.getTime()
    && input.now.getTime() <= input.request.counterpartConfirmBefore.getTime()) {
    return input.request;
  }
  return { ...input.request, state: "expired" };
}

function createWaitingRequest(input: {
  readonly requestId: string;
  readonly actorCharacterId: string;
  readonly counterpartCharacterId: string;
  readonly progress: FriendshipProgressDecision;
  readonly evidence: FriendshipHandshakeLocationEvidence;
  readonly now: Date;
}): FriendshipHandshakeRequestRecord {
  const firstCharacterId = input.progress.firstCharacterId;
  const secondCharacterId = input.progress.secondCharacterId;
  const actorIsFirst = input.actorCharacterId === firstCharacterId;
  return {
    requestId: input.requestId,
    firstCharacterId,
    secondCharacterId,
    chatId: input.progress.eligibleChatId ?? "",
    state: "waiting_counterpart",
    requestedByCharacterId: input.actorCharacterId,
    firstConfirmedAt: actorIsFirst ? input.now : null,
    secondConfirmedAt: actorIsFirst ? null : input.now,
    firstEvidence: actorIsFirst ? input.evidence : null,
    secondEvidence: actorIsFirst ? null : input.evidence,
    counterpartConfirmBefore: new Date(input.now.getTime() + friendshipHandshakeCounterpartWindowMs),
    expiresAt: new Date(input.now.getTime() + friendshipHandshakeRequestExpiryMs),
    establishedAt: null,
    friendshipId: null
  };
}

function assertProgressUnlocked(progress: FriendshipProgressDecision, actorCharacterId: string, counterpartCharacterId: string): void {
  const pairMatches = progress.firstCharacterId === actorCharacterId && progress.secondCharacterId === counterpartCharacterId
    || progress.firstCharacterId === counterpartCharacterId && progress.secondCharacterId === actorCharacterId;
  if (!pairMatches) {
    throw new FriendshipHandshakeDomainError("FRIENDSHIP_PROGRESS_PAIR_MISMATCH", "Friendship progress pair does not match handshake pair.");
  }
  if (!progress.unlocked || !progress.eligibleChatId) {
    throw new FriendshipHandshakeDomainError("FRIENDSHIP_PROGRESS_INSUFFICIENT", "Friendship progress is insufficient.");
  }
}

function assertFreshVerifiedEvidence(evidence: FriendshipHandshakeLocationEvidence, now: Date): void {
  if (evidence.evidenceKind !== "verified_location") {
    throw new FriendshipHandshakeDomainError("HANDSHAKE_VERIFIED_LOCATION_REQUIRED", "Verified location evidence is required.");
  }
  if (evidence.locationState !== "clean" || evidence.canAuthorizeExactActions !== true) {
    throw new FriendshipHandshakeDomainError("HANDSHAKE_VERIFIED_LOCATION_REQUIRED", "Clean exact-action location evidence is required.");
  }
  assertLocationPoint(evidence.point);
  assertValidDate(evidence.capturedAt, "HANDSHAKE_LOCATION_TIMESTAMP_INVALID", "Location evidence timestamp must be valid.");
  if (!Number.isFinite(evidence.accuracyMeters) || evidence.accuracyMeters < 0) {
    throw new FriendshipHandshakeDomainError("HANDSHAKE_LOCATION_ACCURACY_INVALID", "Location evidence accuracy must be a non-negative number.");
  }
  const ageMs = now.getTime() - evidence.capturedAt.getTime();
  if (ageMs < 0 || ageMs > friendshipHandshakeEvidenceFreshnessMs) {
    throw new FriendshipHandshakeDomainError("HANDSHAKE_LOCATION_STALE", "Location evidence is too stale for friendship confirmation.");
  }
}

function assertHandshakeDistance(first: FriendshipHandshakeLocationEvidence, second: FriendshipHandshakeLocationEvidence): void {
  if (distanceMeters(first.point, second.point) > friendshipHandshakeMaxDistanceMeters) {
    throw new FriendshipHandshakeDomainError("HANDSHAKE_DISTANCE_REQUIRED", "Characters must confirm within handshake distance.");
  }
}

function assertRequestMatchesPair(
  request: FriendshipHandshakeRequestRecord,
  actorCharacterId: string,
  counterpartCharacterId: string,
  eligibleChatId: string | null
): void {
  const pairMatches = request.firstCharacterId === actorCharacterId && request.secondCharacterId === counterpartCharacterId
    || request.firstCharacterId === counterpartCharacterId && request.secondCharacterId === actorCharacterId;
  if (!pairMatches) {
    throw new FriendshipHandshakeDomainError("FRIENDSHIP_REQUEST_PAIR_MISMATCH", "Friendship request pair does not match confirmation pair.");
  }
  if (eligibleChatId && request.chatId !== eligibleChatId) {
    throw new FriendshipHandshakeDomainError("FRIENDSHIP_REQUEST_CHAT_MISMATCH", "Friendship request chat does not match unlocked progress chat.");
  }
}

function confirmationFor(request: FriendshipHandshakeRequestRecord, characterId: string): FriendshipHandshakeConfirmation | null {
  if (characterId === request.firstCharacterId && request.firstConfirmedAt && request.firstEvidence) {
    return { characterId, confirmedAt: request.firstConfirmedAt, evidence: request.firstEvidence };
  }
  if (characterId === request.secondCharacterId && request.secondConfirmedAt && request.secondEvidence) {
    return { characterId, confirmedAt: request.secondConfirmedAt, evidence: request.secondEvidence };
  }
  return null;
}

function otherCharacterId(request: FriendshipHandshakeRequestRecord, characterId: string): string {
  return characterId === request.firstCharacterId ? request.secondCharacterId : request.firstCharacterId;
}

function deterministicFriendshipId(firstCharacterId: string, secondCharacterId: string): string {
  return `friendship-${[firstCharacterId, secondCharacterId].sort().join("-")}`;
}

function distanceMeters(a: { readonly latitude: number; readonly longitude: number }, b: { readonly latitude: number; readonly longitude: number }): number {
  const earthRadiusMeters = 6_371_000;
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const deltaLat = toRadians(b.latitude - a.latitude);
  const deltaLon = toRadians(b.longitude - a.longitude);
  const haversine = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return 2 * earthRadiusMeters * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function assertLocationPoint(point: { readonly latitude: number; readonly longitude: number }): void {
  if (!Number.isFinite(point.latitude) || point.latitude < -90 || point.latitude > 90) {
    throw new FriendshipHandshakeDomainError("HANDSHAKE_LOCATION_LATITUDE_INVALID", "Location latitude must be between -90 and 90.");
  }
  if (!Number.isFinite(point.longitude) || point.longitude < -180 || point.longitude > 180) {
    throw new FriendshipHandshakeDomainError("HANDSHAKE_LOCATION_LONGITUDE_INVALID", "Location longitude must be between -180 and 180.");
  }
}

function assertOpaqueId(value: string, code: string, message: string): void {
  if (!value) {
    throw new FriendshipHandshakeDomainError(code, message);
  }
}

function assertValidDate(value: Date, code: string, message: string): void {
  if (!Number.isFinite(value.getTime())) {
    throw new FriendshipHandshakeDomainError(code, message);
  }
}

function toRadians(degrees: number): number {
  return degrees * Math.PI / 180;
}
