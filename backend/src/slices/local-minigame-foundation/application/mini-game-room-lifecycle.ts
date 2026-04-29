import {
  assertMiniGameDefinitionActive,
  assertMiniGameLocationEligibility,
  assertMiniGameSocialSpotEligibility,
  assertParticipantCanLeave,
  assertRoomCanAcceptJoin,
  assertRoomCanCancel,
  assertRoomCanStart,
  createMiniGameLifecycleEventPayload,
  createMiniGameParticipant,
  createMiniGameRoom,
  createMiniGameSession,
  MiniGameFoundationDomainError,
  transitionMiniGameParticipantLeft,
  transitionMiniGameRoomCancelled,
  transitionMiniGameRoomStarted,
  transitionMiniGameSessionCancelled,
  trustWarningFromTrustLevel,
  type MiniGameDefinition,
  type MiniGameLifecycleEventType,
  type MiniGameLocationEligibility,
  type MiniGameParticipant,
  type MiniGameRoom,
  type MiniGameSession
} from "../domain/mini-game-foundation.js";
import {
  assertOutboxEventDraftMatchesContract,
  type EventPayloadContract,
  type OutboxEventDraft
} from "../../../platform/outbox/index.js";

export interface MiniGameRoomLifecycleRepository {
  readonly findDefinitionById: (definitionId: string) => MiniGameDefinition | null | Promise<MiniGameDefinition | null>;
  readonly findRoomById: (roomId: string) => MiniGameRoom | null | Promise<MiniGameRoom | null>;
  readonly listParticipantsByRoomId: (roomId: string) => readonly MiniGameParticipant[] | Promise<readonly MiniGameParticipant[]>;
  readonly findParticipantByRoomAndCharacter: (input: {
    readonly roomId: string;
    readonly characterId: string;
  }) => MiniGameParticipant | null | Promise<MiniGameParticipant | null>;
  readonly findActiveSessionByRoomId: (roomId: string) => MiniGameSession | null | Promise<MiniGameSession | null>;
  readonly findLifecycleOperation: (operationKey: string) => MiniGameLifecycleIdempotencyRecord | null | Promise<MiniGameLifecycleIdempotencyRecord | null>;
  readonly commitLifecycleMutation: (commit: MiniGameLifecycleAtomicCommit) => void | Promise<void>;
}

export interface MiniGameLifecycleDependencies {
  readonly repository: MiniGameRoomLifecycleRepository;
}

export interface MiniGameLifecycleResult {
  readonly room: MiniGameRoom;
  readonly participant?: MiniGameParticipant;
  readonly session?: MiniGameSession;
  readonly event: OutboxEventDraft;
}

export interface MiniGameLifecycleIdempotencyRecord<T = MiniGameLifecycleResult> {
  readonly operationKey: string;
  readonly requestHash: string;
  readonly result: T;
}

export interface MiniGameLifecycleAtomicCommit {
  readonly idempotencyRecord: MiniGameLifecycleIdempotencyRecord;
  readonly outboxEvent: OutboxEventDraft;
  readonly upsertRooms?: readonly MiniGameRoom[];
  readonly upsertParticipants?: readonly MiniGameParticipant[];
  readonly upsertSessions?: readonly MiniGameSession[];
}

interface MiniGameLifecycleMutationDraft {
  readonly result: MiniGameLifecycleResult;
  readonly upsertRooms?: readonly MiniGameRoom[];
  readonly upsertParticipants?: readonly MiniGameParticipant[];
  readonly upsertSessions?: readonly MiniGameSession[];
}

export interface MiniGameCreateRoomCommand extends MiniGameLifecycleDependencies {
  readonly operationId: string;
  readonly actorCharacterId: string;
  readonly definitionId: string;
  readonly roomId: string;
  readonly participantId: string;
  readonly now: Date;
  readonly capacity?: number;
  readonly expiresAt?: Date | null;
  readonly eligibility: MiniGameLocationEligibility;
}

export interface MiniGameJoinRoomCommand extends MiniGameLifecycleDependencies {
  readonly operationId: string;
  readonly actorCharacterId: string;
  readonly roomId: string;
  readonly participantId: string;
  readonly now: Date;
  readonly eligibility: MiniGameLocationEligibility;
}

export interface MiniGameStartRoomCommand extends MiniGameLifecycleDependencies {
  readonly operationId: string;
  readonly actorCharacterId: string;
  readonly roomId: string;
  readonly sessionId: string;
  readonly now: Date;
  readonly eligibility: MiniGameLocationEligibility;
}

export interface MiniGameLeaveRoomCommand extends MiniGameLifecycleDependencies {
  readonly operationId: string;
  readonly actorCharacterId: string;
  readonly roomId: string;
  readonly now: Date;
}

export interface MiniGameCancelRoomCommand extends MiniGameLifecycleDependencies {
  readonly operationId: string;
  readonly actorCharacterId: string;
  readonly roomId: string;
  readonly now: Date;
}

export const miniGameLifecycleEventContract: EventPayloadContract = {
  eventType: "mini_game.room_created",
  owningSlice: "local-minigame-foundation",
  eventGroup: "mini_game.*",
  allowedPayloadFields: [
    "room_id",
    "session_id",
    "definition_id",
    "definition_name",
    "participant_character_ids",
    "state",
    "trust_warning_category",
    "revision",
    "occurred_at"
  ],
  forbiddenPayloadFieldNames: [
    "display_location",
    "displayLocation",
    "reward",
    "rewards",
    "dataset",
    "gameplay_state",
    "gameplayState",
    "inventory",
    "score"
  ],
  topicKeyPattern: /^mini_game:room:[A-Za-z0-9_.:-]+$/
};

export async function createMiniGameRoomLifecycle(input: MiniGameCreateRoomCommand): Promise<MiniGameLifecycleResult> {
  return runIdempotent(input, "mini-game:create-room", {
    actorCharacterId: input.actorCharacterId,
    definitionId: input.definitionId,
    capacity: input.capacity ?? null,
    expiresAt: input.expiresAt?.toISOString() ?? null
  }, async () => {
    const definition = await requireDefinition(input.repository, input.definitionId);
    assertMiniGameDefinitionActive(definition);
    assertMiniGameLocationEligibility(input.eligibility);
    assertMiniGameSocialSpotEligibility({ definition, eligibility: input.eligibility });

    const room = createMiniGameRoom({
      id: input.roomId,
      definitionId: definition.id,
      hostCharacterId: input.actorCharacterId,
      state: "waiting",
      capacity: input.capacity ?? definition.maxParticipants,
      spotId: definition.requiresSocialSpot ? input.eligibility.currentSocialSpotId ?? null : null,
      createdAt: input.now,
      expiresAt: input.expiresAt ?? null
    });
    if (room.capacity < definition.minParticipants || room.capacity > definition.maxParticipants) {
      throw new MiniGameFoundationDomainError("MINI_GAME_ROOM_CAPACITY_INVALID", "Room capacity must fit mini-game participant limits.");
    }
    const participant = createMiniGameParticipant({
      id: input.participantId,
      roomId: room.id,
      characterId: input.actorCharacterId,
      state: "joined",
      trustWarning: trustWarningFromTrustLevel(input.eligibility.trustLevel),
      joinedAt: input.now
    });

    return draftLifecycleMutation("mini_game.room_created", room, definition, [participant], input.now, {
      participant,
      trustWarning: participant.trustWarning,
      upsertRooms: [room],
      upsertParticipants: [participant]
    });
  });
}

export async function joinMiniGameRoomLifecycle(input: MiniGameJoinRoomCommand): Promise<MiniGameLifecycleResult> {
  return runIdempotent(input, "mini-game:join-room", {
    actorCharacterId: input.actorCharacterId,
    roomId: input.roomId
  }, async () => {
    const room = await requireRoom(input.repository, input.roomId);
    const definition = await requireDefinition(input.repository, room.definitionId);
    const participants = [...await input.repository.listParticipantsByRoomId(room.id)];
    const existing = await input.repository.findParticipantByRoomAndCharacter({ roomId: room.id, characterId: input.actorCharacterId });
    if (existing?.state === "joined") {
      throw new MiniGameFoundationDomainError("MINI_GAME_PARTICIPANT_ALREADY_JOINED", "Character already joined the mini-game room.");
    }
    assertRoomCanAcceptJoin({ room, joinedParticipantCount: joinedCount(participants), now: input.now });
    assertMiniGameLocationEligibility(input.eligibility);
    assertMiniGameSocialSpotEligibility({ definition, eligibility: input.eligibility, roomSpotId: room.spotId });

    const participant = createMiniGameParticipant({
      id: input.participantId,
      roomId: room.id,
      characterId: input.actorCharacterId,
      state: "joined",
      trustWarning: trustWarningFromTrustLevel(input.eligibility.trustLevel),
      joinedAt: input.now
    });
    const nextParticipants = [...participants, participant];
    return draftLifecycleMutation("mini_game.participant_joined", room, definition, nextParticipants, input.now, {
      participant,
      trustWarning: participant.trustWarning,
      upsertParticipants: [participant]
    });
  });
}

export async function startMiniGameRoomLifecycle(input: MiniGameStartRoomCommand): Promise<MiniGameLifecycleResult> {
  return runIdempotent(input, "mini-game:start-room", {
    actorCharacterId: input.actorCharacterId,
    roomId: input.roomId
  }, async () => {
    const room = await requireRoom(input.repository, input.roomId);
    const definition = await requireDefinition(input.repository, room.definitionId);
    const participants = await input.repository.listParticipantsByRoomId(room.id);
    assertRoomCanStart({ room, definition, joinedParticipantCount: joinedCount(participants), actorCharacterId: input.actorCharacterId, now: input.now });
    assertMiniGameLocationEligibility(input.eligibility);
    assertMiniGameSocialSpotEligibility({ definition, eligibility: input.eligibility, roomSpotId: room.spotId });

    const startedRoom = transitionMiniGameRoomStarted(room);
    const session = createMiniGameSession({
      id: input.sessionId,
      roomId: room.id,
      definitionId: definition.id,
      state: "active",
      startedAt: input.now
    });
    return draftLifecycleMutation("mini_game.started", startedRoom, definition, participants, input.now, {
      session,
      upsertRooms: [startedRoom],
      upsertSessions: [session]
    });
  });
}

export async function leaveMiniGameRoomLifecycle(input: MiniGameLeaveRoomCommand): Promise<MiniGameLifecycleResult> {
  return runIdempotent(input, "mini-game:leave-room", {
    actorCharacterId: input.actorCharacterId,
    roomId: input.roomId
  }, async () => {
    const room = await requireRoom(input.repository, input.roomId);
    const definition = await requireDefinition(input.repository, room.definitionId);
    const participant = await input.repository.findParticipantByRoomAndCharacter({ roomId: room.id, characterId: input.actorCharacterId });
    assertParticipantCanLeave({ room, participant, now: input.now });
    const leftParticipant = transitionMiniGameParticipantLeft(participant as MiniGameParticipant);
    const participants = (await input.repository.listParticipantsByRoomId(room.id)).map((current) => current.id === leftParticipant.id ? leftParticipant : current);
    return draftLifecycleMutation("mini_game.participant_left", room, definition, participants, input.now, {
      participant: leftParticipant,
      trustWarning: leftParticipant.trustWarning,
      upsertParticipants: [leftParticipant]
    });
  });
}

export async function cancelMiniGameRoomLifecycle(input: MiniGameCancelRoomCommand): Promise<MiniGameLifecycleResult> {
  return runIdempotent(input, "mini-game:cancel-room", {
    actorCharacterId: input.actorCharacterId,
    roomId: input.roomId
  }, async () => {
    const room = await requireRoom(input.repository, input.roomId);
    const definition = await requireDefinition(input.repository, room.definitionId);
    assertRoomCanCancel({ room, actorCharacterId: input.actorCharacterId });
    const participants = await input.repository.listParticipantsByRoomId(room.id);
    const activeSession = await input.repository.findActiveSessionByRoomId(room.id);
    const cancelledRoom = transitionMiniGameRoomCancelled(room);
    const cancelledSession = activeSession ? transitionMiniGameSessionCancelled(activeSession, input.now) : undefined;
    return draftLifecycleMutation("mini_game.cancelled", cancelledRoom, definition, participants, input.now, {
      session: cancelledSession,
      upsertRooms: [cancelledRoom],
      upsertSessions: cancelledSession ? [cancelledSession] : []
    });
  });
}

async function runIdempotent<T extends MiniGameLifecycleDependencies & { readonly operationId: string; readonly actorCharacterId: string }>(
  input: T,
  operationType: string,
  payload: Readonly<Record<string, unknown>>,
  execute: () => Promise<MiniGameLifecycleMutationDraft>
): Promise<MiniGameLifecycleResult> {
  assertOperationId(input.operationId);
  const operationKey = `${input.actorCharacterId}:${operationType}:${input.operationId}`;
  const requestHash = stableStringify(payload);
  const existing = await input.repository.findLifecycleOperation(operationKey);
  if (existing) {
    if (existing.requestHash !== requestHash) {
      throw new MiniGameFoundationDomainError("MINI_GAME_ID_INVALID", "Operation id was reused with different mini-game command payload.");
    }
    return existing.result;
  }
  const draft = await execute();
  await input.repository.commitLifecycleMutation({
    idempotencyRecord: { operationKey, requestHash, result: draft.result },
    outboxEvent: draft.result.event,
    upsertRooms: draft.upsertRooms,
    upsertParticipants: draft.upsertParticipants,
    upsertSessions: draft.upsertSessions
  });
  return draft.result;
}

function draftLifecycleMutation(
  eventType: MiniGameLifecycleEventType,
  room: MiniGameRoom,
  definition: MiniGameDefinition,
  participants: readonly MiniGameParticipant[],
  occurredAt: Date,
  options: {
    readonly session?: MiniGameSession;
    readonly trustWarning?: MiniGameParticipant["trustWarning"];
    readonly participant?: MiniGameParticipant;
    readonly upsertRooms?: readonly MiniGameRoom[];
    readonly upsertParticipants?: readonly MiniGameParticipant[];
    readonly upsertSessions?: readonly MiniGameSession[];
  } = {}
): MiniGameLifecycleMutationDraft {
  const event = createLifecycleEventDraft(eventType, room, definition, participants, occurredAt, options.session, options.trustWarning);
  return {
    result: { room, participant: options.participant, session: options.session, event },
    upsertRooms: options.upsertRooms,
    upsertParticipants: options.upsertParticipants,
    upsertSessions: options.upsertSessions
  };
}

function createLifecycleEventDraft(
  eventType: MiniGameLifecycleEventType,
  room: MiniGameRoom,
  definition: MiniGameDefinition,
  participants: readonly MiniGameParticipant[],
  occurredAt: Date,
  session?: MiniGameSession,
  trustWarning?: MiniGameParticipant["trustWarning"]
): OutboxEventDraft {
  const event = {
    eventType,
    owningSlice: "local-minigame-foundation",
    eventGroup: "mini_game.*",
    topicKey: `mini_game:room:${room.id}`,
    payload: createMiniGameLifecycleEventPayload({
      room,
      definition,
      participants,
      eventType,
      occurredAt,
      session,
      revision: occurredAt.getTime(),
      trustWarning
    }),
    producerSource: "local-minigame-foundation.application.mini-game-room-lifecycle"
  } satisfies OutboxEventDraft;
  assertOutboxEventDraftMatchesContract(event, { ...miniGameLifecycleEventContract, eventType });
  return event;
}

async function requireDefinition(repository: MiniGameRoomLifecycleRepository, definitionId: string): Promise<MiniGameDefinition> {
  const definition = await repository.findDefinitionById(definitionId);
  if (!definition) {
    throw new MiniGameFoundationDomainError("MINI_GAME_ID_INVALID", "Mini-game definition was not found.");
  }
  return definition;
}

async function requireRoom(repository: MiniGameRoomLifecycleRepository, roomId: string): Promise<MiniGameRoom> {
  const room = await repository.findRoomById(roomId);
  if (!room) {
    throw new MiniGameFoundationDomainError("MINI_GAME_ID_INVALID", "Mini-game room was not found.");
  }
  return room;
}

function joinedCount(participants: readonly MiniGameParticipant[]): number {
  return participants.filter((participant) => participant.state === "joined").length;
}

function assertOperationId(operationId: string): void {
  if (typeof operationId !== "string" || operationId.trim().length === 0) {
    throw new MiniGameFoundationDomainError("MINI_GAME_ID_INVALID", "operation_id is required for mini-game mutations.");
  }
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  if (value && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, nested]) => `${JSON.stringify(key)}:${stableStringify(nested)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}
