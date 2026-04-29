export type MiniGameRoomState = "waiting" | "started" | "cancelled" | "expired";
export type MiniGameSessionState = "active" | "completed" | "cancelled";
export type MiniGameParticipantState = "joined" | "left";
export type MiniGameTrustWarning = "none" | "restricted" | "review_required";
export type MiniGameTrustLevel = "clean" | "watch" | "restricted" | "review_required";
export type MiniGameLifecycleEventType =
  | "mini_game.room_created"
  | "mini_game.participant_joined"
  | "mini_game.participant_left"
  | "mini_game.started"
  | "mini_game.cancelled";

export interface MiniGameDefinition {
  readonly id: string;
  readonly key: string;
  readonly name: string;
  readonly minParticipants: number;
  readonly maxParticipants: number;
  readonly requiresSocialSpot: boolean;
  readonly active: boolean;
}

export interface MiniGameRoom {
  readonly id: string;
  readonly definitionId: string;
  readonly hostCharacterId: string;
  readonly state: MiniGameRoomState;
  readonly capacity: number;
  readonly spotId?: string | null;
  readonly createdAt: Date;
  readonly expiresAt?: Date | null;
}

export interface MiniGameParticipant {
  readonly id: string;
  readonly roomId: string;
  readonly characterId: string;
  readonly state: MiniGameParticipantState;
  readonly trustWarning: MiniGameTrustWarning;
  readonly joinedAt: Date;
}

export interface MiniGameSession {
  readonly id: string;
  readonly roomId: string;
  readonly definitionId: string;
  readonly state: MiniGameSessionState;
  readonly startedAt: Date;
  readonly endedAt?: Date | null;
}

export interface MiniGameLocationEligibility {
  readonly locationState: "clean" | "suspicious" | "stale" | "denied";
  readonly verifiedLocation: unknown | null;
  readonly canAuthorizeExactActions: boolean;
  readonly currentSocialSpotId?: string | null;
  readonly trustLevel?: MiniGameTrustLevel;
}

export interface MiniGameLifecycleEventPayload {
  readonly [key: string]: unknown;
  readonly room_id: string;
  readonly session_id?: string;
  readonly definition_id: string;
  readonly definition_name: string;
  readonly participant_character_ids: readonly string[];
  readonly state: MiniGameRoomState | MiniGameSessionState;
  readonly trust_warning_category: MiniGameTrustWarning;
  readonly revision: string;
  readonly occurred_at: string;
}

export type MiniGameFoundationErrorCode =
  | "MINI_GAME_ID_INVALID"
  | "MINI_GAME_KEY_INVALID"
  | "MINI_GAME_NAME_INVALID"
  | "MINI_GAME_PARTICIPANT_LIMIT_INVALID"
  | "MINI_GAME_ROOM_STATE_INVALID"
  | "MINI_GAME_ROOM_CAPACITY_INVALID"
  | "MINI_GAME_ROOM_EXPIRY_INVALID"
  | "MINI_GAME_PARTICIPANT_STATE_INVALID"
  | "MINI_GAME_TRUST_WARNING_INVALID"
  | "MINI_GAME_TRUST_LEVEL_INVALID"
  | "MINI_GAME_SESSION_STATE_INVALID"
  | "MINI_GAME_SESSION_END_INVALID"
  | "MINI_GAME_DEFINITION_INACTIVE"
  | "MINI_GAME_LOCATION_REQUIRED"
  | "MINI_GAME_SOCIAL_SPOT_REQUIRED"
  | "MINI_GAME_ROOM_FULL"
  | "MINI_GAME_ROOM_NOT_WAITING"
  | "MINI_GAME_ROOM_NOT_STARTED"
  | "MINI_GAME_ROOM_HOST_REQUIRED"
  | "MINI_GAME_PARTICIPANT_ALREADY_JOINED"
  | "MINI_GAME_PARTICIPANT_NOT_JOINED"
  | "MINI_GAME_PARTICIPANTS_INSUFFICIENT";

export class MiniGameFoundationDomainError extends Error {
  readonly code: MiniGameFoundationErrorCode;

  constructor(code: MiniGameFoundationErrorCode, message: string) {
    super(message);
    this.name = "MiniGameFoundationDomainError";
    this.code = code;
  }
}

export function createMiniGameDefinition(input: MiniGameDefinition): MiniGameDefinition {
  assertId(input.id);
  const key = normalizeKey(input.key);
  const name = input.name.trim();
  if (name.length === 0 || name.length > 80) {
    throw new MiniGameFoundationDomainError("MINI_GAME_NAME_INVALID", "Mini-game name must be 1-80 characters.");
  }
  assertParticipantLimits(input.minParticipants, input.maxParticipants);
  return {
    id: input.id,
    key,
    name,
    minParticipants: input.minParticipants,
    maxParticipants: input.maxParticipants,
    requiresSocialSpot: input.requiresSocialSpot,
    active: input.active
  };
}

export function createMiniGameRoom(input: MiniGameRoom): MiniGameRoom {
  assertId(input.id);
  assertId(input.definitionId);
  assertId(input.hostCharacterId);
  assertOptionalId(input.spotId ?? null);
  assertRoomState(input.state);
  assertPositiveInteger(input.capacity, "MINI_GAME_ROOM_CAPACITY_INVALID", "Room capacity must be a positive integer.");
  assertDate(input.createdAt, "MINI_GAME_ROOM_EXPIRY_INVALID", "Room createdAt must be a valid date.");
  if (input.expiresAt) {
    assertDate(input.expiresAt, "MINI_GAME_ROOM_EXPIRY_INVALID", "Room expiresAt must be a valid date.");
    if (input.expiresAt.getTime() <= input.createdAt.getTime()) {
      throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_EXPIRY_INVALID", "Room expiresAt must be after createdAt.");
    }
  }
  return {
    id: input.id,
    definitionId: input.definitionId,
    hostCharacterId: input.hostCharacterId,
    state: input.state,
    capacity: input.capacity,
    spotId: input.spotId ?? null,
    createdAt: copyDate(input.createdAt),
    expiresAt: copyOptionalDate(input.expiresAt ?? null)
  };
}

export function createMiniGameParticipant(input: MiniGameParticipant): MiniGameParticipant {
  assertId(input.id);
  assertId(input.roomId);
  assertId(input.characterId);
  assertParticipantState(input.state);
  assertTrustWarning(input.trustWarning);
  assertDate(input.joinedAt, "MINI_GAME_ROOM_EXPIRY_INVALID", "Participant joinedAt must be a valid date.");
  return {
    id: input.id,
    roomId: input.roomId,
    characterId: input.characterId,
    state: input.state,
    trustWarning: input.trustWarning,
    joinedAt: copyDate(input.joinedAt)
  };
}

export function createMiniGameSession(input: MiniGameSession): MiniGameSession {
  assertId(input.id);
  assertId(input.roomId);
  assertId(input.definitionId);
  assertSessionState(input.state);
  assertDate(input.startedAt, "MINI_GAME_SESSION_END_INVALID", "Session startedAt must be a valid date.");
  if (input.endedAt) {
    assertDate(input.endedAt, "MINI_GAME_SESSION_END_INVALID", "Session endedAt must be a valid date.");
    if (input.endedAt.getTime() < input.startedAt.getTime()) {
      throw new MiniGameFoundationDomainError("MINI_GAME_SESSION_END_INVALID", "Session endedAt cannot be before startedAt.");
    }
  }
  return {
    id: input.id,
    roomId: input.roomId,
    definitionId: input.definitionId,
    state: input.state,
    startedAt: copyDate(input.startedAt),
    endedAt: copyOptionalDate(input.endedAt ?? null)
  };
}

export function assertMiniGameDefinitionActive(definition: MiniGameDefinition): void {
  if (!definition.active) {
    throw new MiniGameFoundationDomainError("MINI_GAME_DEFINITION_INACTIVE", "Mini-game definition is not active.");
  }
}

export function assertMiniGameLocationEligibility(input: MiniGameLocationEligibility): void {
  assertTrustLevel(input.trustLevel ?? "clean");
  if (input.locationState !== "clean" || input.verifiedLocation == null || input.canAuthorizeExactActions !== true) {
    throw new MiniGameFoundationDomainError("MINI_GAME_LOCATION_REQUIRED", "Verified location is required for mini-game exact actions.");
  }
}

export function assertMiniGameSocialSpotEligibility(input: {
  readonly definition: MiniGameDefinition;
  readonly eligibility: MiniGameLocationEligibility;
  readonly roomSpotId?: string | null;
}): void {
  if (!input.definition.requiresSocialSpot) {
    return;
  }
  const currentSocialSpotId = input.eligibility.currentSocialSpotId ?? null;
  if (!currentSocialSpotId || (input.roomSpotId && currentSocialSpotId !== input.roomSpotId)) {
    throw new MiniGameFoundationDomainError("MINI_GAME_SOCIAL_SPOT_REQUIRED", "Mini-game requires an active social spot.");
  }
}

export function trustWarningFromTrustLevel(trustLevel: MiniGameTrustLevel | undefined): MiniGameTrustWarning {
  assertTrustLevel(trustLevel ?? "clean");
  if (trustLevel === "restricted") {
    return "restricted";
  }
  if (trustLevel === "review_required") {
    return "review_required";
  }
  return "none";
}

export function assertRoomCanAcceptJoin(input: {
  readonly room: MiniGameRoom;
  readonly joinedParticipantCount: number;
  readonly now: Date;
}): void {
  assertRoomWaiting(input.room, input.now);
  if (input.joinedParticipantCount >= input.room.capacity) {
    throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_FULL", "Mini-game room is full.");
  }
}

export function assertRoomCanStart(input: {
  readonly room: MiniGameRoom;
  readonly definition: MiniGameDefinition;
  readonly joinedParticipantCount: number;
  readonly actorCharacterId: string;
  readonly now: Date;
}): void {
  assertRoomWaiting(input.room, input.now);
  if (input.room.hostCharacterId !== input.actorCharacterId) {
    throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_HOST_REQUIRED", "Only room host can start the mini-game room.");
  }
  if (input.joinedParticipantCount < input.definition.minParticipants) {
    throw new MiniGameFoundationDomainError("MINI_GAME_PARTICIPANTS_INSUFFICIENT", "Mini-game room does not have enough participants.");
  }
}

export function assertParticipantCanLeave(input: {
  readonly room: MiniGameRoom;
  readonly participant?: MiniGameParticipant | null;
  readonly now: Date;
}): void {
  if (input.room.state === "cancelled" || input.room.state === "expired") {
    throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_NOT_STARTED", "Mini-game room is not active for leaving.");
  }
  if (input.room.expiresAt && input.room.expiresAt.getTime() <= input.now.getTime()) {
    throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_NOT_WAITING", "Mini-game room has expired.");
  }
  if (!input.participant || input.participant.state !== "joined") {
    throw new MiniGameFoundationDomainError("MINI_GAME_PARTICIPANT_NOT_JOINED", "Character is not a joined mini-game participant.");
  }
}

export function assertRoomCanCancel(input: {
  readonly room: MiniGameRoom;
  readonly actorCharacterId: string;
}): void {
  if (input.room.hostCharacterId !== input.actorCharacterId) {
    throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_HOST_REQUIRED", "Only room host can cancel the mini-game room.");
  }
  if (input.room.state === "cancelled" || input.room.state === "expired") {
    throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_NOT_WAITING", "Mini-game room cannot be cancelled from its current state.");
  }
}

export function transitionMiniGameRoomStarted(room: MiniGameRoom): MiniGameRoom {
  return { ...room, state: "started" };
}

export function transitionMiniGameRoomCancelled(room: MiniGameRoom): MiniGameRoom {
  return { ...room, state: "cancelled" };
}

export function transitionMiniGameParticipantLeft(participant: MiniGameParticipant): MiniGameParticipant {
  return { ...participant, state: "left" };
}

export function transitionMiniGameSessionCancelled(session: MiniGameSession, endedAt: Date): MiniGameSession {
  return createMiniGameSession({ ...session, state: "cancelled", endedAt });
}

export function createMiniGameLifecycleEventPayload(input: {
  readonly room: MiniGameRoom;
  readonly definition: MiniGameDefinition;
  readonly participants: readonly MiniGameParticipant[];
  readonly eventType: MiniGameLifecycleEventType;
  readonly occurredAt: Date;
  readonly session?: MiniGameSession | null;
  readonly revision: string | number | bigint;
  readonly trustWarning?: MiniGameTrustWarning;
}): MiniGameLifecycleEventPayload {
  assertDate(input.occurredAt, "MINI_GAME_SESSION_END_INVALID", "Event occurredAt must be a valid date.");
  const joinedParticipants = input.participants
    .filter((participant) => participant.state === "joined")
    .map((participant) => participant.characterId)
    .sort();
  return {
    room_id: input.room.id,
    ...(input.session ? { session_id: input.session.id } : {}),
    definition_id: input.definition.id,
    definition_name: input.definition.name,
    participant_character_ids: joinedParticipants,
    state: input.session?.state ?? input.room.state,
    trust_warning_category: input.trustWarning ?? maxTrustWarning(input.participants),
    revision: String(input.revision),
    occurred_at: input.occurredAt.toISOString()
  };
}

function assertRoomWaiting(room: MiniGameRoom, now: Date): void {
  if (room.state !== "waiting") {
    throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_NOT_WAITING", "Mini-game room is not waiting.");
  }
  if (room.expiresAt && room.expiresAt.getTime() <= now.getTime()) {
    throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_NOT_WAITING", "Mini-game room has expired.");
  }
}

function normalizeKey(key: string): string {
  const normalized = key.trim().toLowerCase();
  if (!/^[a-z][a-z0-9_-]{2,39}$/.test(normalized)) {
    throw new MiniGameFoundationDomainError(
      "MINI_GAME_KEY_INVALID",
      "Mini-game key must be 3-40 lowercase letters, digits, underscores or dashes."
    );
  }
  return normalized;
}

function assertParticipantLimits(minParticipants: number, maxParticipants: number): void {
  assertPositiveInteger(minParticipants, "MINI_GAME_PARTICIPANT_LIMIT_INVALID", "Minimum participants must be positive.");
  assertPositiveInteger(maxParticipants, "MINI_GAME_PARTICIPANT_LIMIT_INVALID", "Maximum participants must be positive.");
  if (minParticipants > maxParticipants) {
    throw new MiniGameFoundationDomainError(
      "MINI_GAME_PARTICIPANT_LIMIT_INVALID",
      "Minimum participants cannot exceed maximum participants."
    );
  }
}

function assertRoomState(state: MiniGameRoomState): void {
  if (state !== "waiting" && state !== "started" && state !== "cancelled" && state !== "expired") {
    throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_STATE_INVALID", "Mini-game room state is not supported.");
  }
}

function assertParticipantState(state: MiniGameParticipantState): void {
  if (state !== "joined" && state !== "left") {
    throw new MiniGameFoundationDomainError("MINI_GAME_PARTICIPANT_STATE_INVALID", "Mini-game participant state is not supported.");
  }
}

function assertTrustWarning(warning: MiniGameTrustWarning): void {
  if (warning !== "none" && warning !== "restricted" && warning !== "review_required") {
    throw new MiniGameFoundationDomainError("MINI_GAME_TRUST_WARNING_INVALID", "Mini-game trust warning is not supported.");
  }
}

function assertTrustLevel(level: MiniGameTrustLevel): void {
  if (level !== "clean" && level !== "watch" && level !== "restricted" && level !== "review_required") {
    throw new MiniGameFoundationDomainError("MINI_GAME_TRUST_LEVEL_INVALID", "Mini-game trust level is not supported.");
  }
}

function maxTrustWarning(participants: readonly MiniGameParticipant[]): MiniGameTrustWarning {
  if (participants.some((participant) => participant.trustWarning === "review_required")) {
    return "review_required";
  }
  if (participants.some((participant) => participant.trustWarning === "restricted")) {
    return "restricted";
  }
  return "none";
}

function assertSessionState(state: MiniGameSessionState): void {
  if (state !== "active" && state !== "completed" && state !== "cancelled") {
    throw new MiniGameFoundationDomainError("MINI_GAME_SESSION_STATE_INVALID", "Mini-game session state is not supported.");
  }
}

function assertId(id: string): void {
  if (typeof id !== "string" || id.trim().length === 0) {
    throw new MiniGameFoundationDomainError("MINI_GAME_ID_INVALID", "Mini-game entity id is required.");
  }
}

function assertOptionalId(id: string | null): void {
  if (id !== null) {
    assertId(id);
  }
}

function assertPositiveInteger(value: number, code: MiniGameFoundationErrorCode, message: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new MiniGameFoundationDomainError(code, message);
  }
}

function assertDate(date: Date, code: MiniGameFoundationErrorCode, message: string): void {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new MiniGameFoundationDomainError(code, message);
  }
}

function copyDate(date: Date): Date {
  return new Date(date.getTime());
}

function copyOptionalDate(date: Date | null): Date | null {
  return date ? copyDate(date) : null;
}
