import {
  acceptFamilyInvite,
  cancelFamilyLeave,
  completeFamilyLeave,
  createFamilyInvite,
  expireFamilyInvite,
  rejectFamilyInvite,
  requestFamilyLeave,
  type FamilyElderRecord,
  type FamilyInviteRecord,
  type FamilyMemberRecord
} from "../domain/family-membership.js";
import {
  createFamilyInviteCreatedOutboxDraft,
  createFamilyInviteExpiredOutboxDraft,
  createFamilyInviteRejectedOutboxDraft,
  createFamilyLeaveRequestedOutboxDraft,
  createFamilyMemberJoinedOutboxDraft,
  createFamilyMemberLeftOutboxDraft,
  type FamilyOutboxDraft
} from "./family-events.js";

export const createFamilyInviteOperationType = "family.invite";
export const acceptFamilyInviteOperationType = "family.invite.accept";
export const rejectFamilyInviteOperationType = "family.invite.reject";
export const requestFamilyLeaveOperationType = "family.leave.request";
export const cancelFamilyLeaveOperationType = "family.leave.cancel";
export const completeFamilyLeaveOperationType = "family.leave.complete";

export interface FamilyMembershipIdempotencyRecord<TResult> {
  readonly key: string;
  readonly requestHash: string;
  readonly result: TResult;
}

export interface FamilyMembershipIdempotencyStore<TResult> {
  get(key: string): FamilyMembershipIdempotencyRecord<TResult> | undefined;
  set(record: FamilyMembershipIdempotencyRecord<TResult>): void;
}

interface FamilyMembershipResultBase {
  readonly outboxEventDraft: FamilyOutboxDraft;
  readonly revision: string;
  readonly idempotency: {
    readonly key: string;
    readonly operationType: string;
    readonly operationId: string;
    readonly requestHash: string;
    readonly replayed: boolean;
  };
}

export interface CreateFamilyInviteCommand {
  readonly operation_id: string;
  readonly familyId: string;
  readonly inviteId: string;
  readonly actorCharacterId: string;
  readonly invitedCharacterId: string;
  readonly inviterMember: FamilyMemberRecord | null;
  readonly inviterElder: FamilyElderRecord | null;
  readonly invitedMember?: FamilyMemberRecord | null;
  readonly existingInvite?: FamilyInviteRecord | null;
  readonly now: Date;
  readonly expiresAt?: Date | null;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: FamilyMembershipIdempotencyStore<CreateFamilyInviteResult>;
}

export interface CreateFamilyInviteResult extends FamilyMembershipResultBase {
  readonly invite: FamilyInviteRecord;
}

export interface AnswerFamilyInviteCommand {
  readonly operation_id: string;
  readonly actorCharacterId: string;
  readonly invite: FamilyInviteRecord;
  readonly existingMember?: FamilyMemberRecord | null;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: FamilyMembershipIdempotencyStore<AnswerFamilyInviteResult>;
}

export interface AnswerFamilyInviteResult extends FamilyMembershipResultBase {
  readonly invite: FamilyInviteRecord;
  readonly member?: FamilyMemberRecord;
}

export interface FamilyLeaveCommand {
  readonly operation_id: string;
  readonly actorCharacterId: string;
  readonly member: FamilyMemberRecord;
  readonly activeElder?: FamilyElderRecord | null;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: FamilyMembershipIdempotencyStore<FamilyLeaveResult>;
}

export interface FamilyLeaveResult extends FamilyMembershipResultBase {
  readonly member: FamilyMemberRecord;
}

export class FamilyMembershipCommandError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FamilyMembershipCommandError";
  }
}

export function createFamilyInviteCommand(command: CreateFamilyInviteCommand): CreateFamilyInviteResult {
  return executeIdempotent({
    actorCharacterId: command.actorCharacterId,
    operationId: command.operation_id,
    operationType: createFamilyInviteOperationType,
    requestHash: stableHash(JSON.stringify({
      familyId: command.familyId,
      inviteId: command.inviteId,
      actorCharacterId: command.actorCharacterId,
      invitedCharacterId: command.invitedCharacterId,
      expiresAt: command.expiresAt?.toISOString() ?? null
    })),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const invite = createFamilyInvite({
        inviteId: command.inviteId,
        familyId: command.familyId,
        invitedByCharacterId: command.actorCharacterId,
        invitedCharacterId: command.invitedCharacterId,
        inviterMember: command.inviterMember,
        inviterElder: command.inviterElder,
        invitedMember: command.invitedMember,
        existingInvite: command.existingInvite,
        now: command.now,
        expiresAt: command.expiresAt
      });
      const revision = nextRevision(command.currentRevision);
      return {
        invite,
        outboxEventDraft: createFamilyInviteCreatedOutboxDraft({ invite, revision, occurredAt: command.now }),
        revision,
        idempotency
      };
    }
  });
}

export function acceptFamilyInviteCommand(command: AnswerFamilyInviteCommand): AnswerFamilyInviteResult {
  return executeIdempotent({
    actorCharacterId: command.actorCharacterId,
    operationId: command.operation_id,
    operationType: acceptFamilyInviteOperationType,
    requestHash: stableHash(JSON.stringify({ inviteId: command.invite.inviteId, actorCharacterId: command.actorCharacterId, answer: "accept" })),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const decision = acceptFamilyInvite({ invite: command.invite, actorCharacterId: command.actorCharacterId, existingMember: command.existingMember, now: command.now });
      const revision = nextRevision(command.currentRevision);
      return {
        invite: decision.invite,
        member: decision.member,
        outboxEventDraft: createFamilyMemberJoinedOutboxDraft({ member: decision.member, revision, occurredAt: command.now }),
        revision,
        idempotency
      };
    }
  });
}

export function rejectFamilyInviteCommand(command: AnswerFamilyInviteCommand): AnswerFamilyInviteResult {
  return executeIdempotent({
    actorCharacterId: command.actorCharacterId,
    operationId: command.operation_id,
    operationType: rejectFamilyInviteOperationType,
    requestHash: stableHash(JSON.stringify({ inviteId: command.invite.inviteId, actorCharacterId: command.actorCharacterId, answer: "reject" })),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const invite = rejectFamilyInvite({ invite: command.invite, actorCharacterId: command.actorCharacterId, now: command.now });
      const revision = nextRevision(command.currentRevision);
      return {
        invite,
        outboxEventDraft: createFamilyInviteRejectedOutboxDraft({ invite, revision, occurredAt: command.now }),
        revision,
        idempotency
      };
    }
  });
}

export function expireFamilyInviteCommand(command: Omit<AnswerFamilyInviteCommand, "actorCharacterId" | "existingMember"> & { readonly actorCharacterId?: string }): AnswerFamilyInviteResult {
  const actorCharacterId = command.actorCharacterId ?? command.invite.invitedCharacterId;
  return executeIdempotent({
    actorCharacterId,
    operationId: command.operation_id,
    operationType: "family.invite.expire",
    requestHash: stableHash(JSON.stringify({ inviteId: command.invite.inviteId, actorCharacterId, answer: "expire" })),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const invite = expireFamilyInvite({ invite: command.invite, now: command.now });
      const revision = nextRevision(command.currentRevision);
      return {
        invite,
        outboxEventDraft: createFamilyInviteExpiredOutboxDraft({ invite, revision, occurredAt: command.now }),
        revision,
        idempotency
      };
    }
  });
}

export function requestFamilyLeaveCommand(command: FamilyLeaveCommand): FamilyLeaveResult {
  return executeIdempotent({
    actorCharacterId: command.actorCharacterId,
    operationId: command.operation_id,
    operationType: requestFamilyLeaveOperationType,
    requestHash: stableHash(JSON.stringify({ familyId: command.member.familyId, actorCharacterId: command.actorCharacterId, action: "request" })),
    store: command.idempotencyStore,
    build: (idempotency) => {
      assertActorMatchesMember(command.actorCharacterId, command.member);
      const member = requestFamilyLeave({ member: command.member, activeElder: command.activeElder, now: command.now });
      const revision = nextRevision(command.currentRevision);
      return {
        member,
        outboxEventDraft: createFamilyLeaveRequestedOutboxDraft({ member, revision, occurredAt: command.now }),
        revision,
        idempotency
      };
    }
  });
}

export function cancelFamilyLeaveCommand(command: FamilyLeaveCommand): FamilyLeaveResult {
  return executeIdempotent({
    actorCharacterId: command.actorCharacterId,
    operationId: command.operation_id,
    operationType: cancelFamilyLeaveOperationType,
    requestHash: stableHash(JSON.stringify({ familyId: command.member.familyId, actorCharacterId: command.actorCharacterId, action: "cancel" })),
    store: command.idempotencyStore,
    build: (idempotency) => {
      assertActorMatchesMember(command.actorCharacterId, command.member);
      const member = cancelFamilyLeave({ member: command.member, now: command.now });
      const revision = nextRevision(command.currentRevision);
      return {
        member,
        outboxEventDraft: createFamilyLeaveRequestedOutboxDraft({ member, revision, occurredAt: command.now }),
        revision,
        idempotency
      };
    }
  });
}

export function completeFamilyLeaveCommand(command: FamilyLeaveCommand): FamilyLeaveResult {
  return executeIdempotent({
    actorCharacterId: command.actorCharacterId,
    operationId: command.operation_id,
    operationType: completeFamilyLeaveOperationType,
    requestHash: stableHash(JSON.stringify({ familyId: command.member.familyId, actorCharacterId: command.actorCharacterId, action: "complete" })),
    store: command.idempotencyStore,
    build: (idempotency) => {
      assertActorMatchesMember(command.actorCharacterId, command.member);
      const member = completeFamilyLeave({ member: command.member, now: command.now });
      const revision = nextRevision(command.currentRevision);
      return {
        member,
        outboxEventDraft: createFamilyMemberLeftOutboxDraft({ member, revision, occurredAt: command.now }),
        revision,
        idempotency
      };
    }
  });
}

export function createInMemoryFamilyMembershipIdempotencyStore<TResult>(): FamilyMembershipIdempotencyStore<TResult> {
  const records = new Map<string, FamilyMembershipIdempotencyRecord<TResult>>();
  return {
    get: (key) => records.get(key),
    set: (record) => {
      records.set(record.key, record);
    }
  };
}

export function familyMembershipOperationKey(characterId: string, operationType: string, operationId: string): string {
  return `${characterId}:${operationType}:${operationId}`;
}

function executeIdempotent<TResult extends FamilyMembershipResultBase>(input: {
  readonly actorCharacterId: string;
  readonly operationId: string;
  readonly operationType: string;
  readonly requestHash: string;
  readonly store?: FamilyMembershipIdempotencyStore<TResult>;
  readonly build: (idempotency: TResult["idempotency"]) => TResult;
}): TResult {
  if (!input.operationId) {
    throw new FamilyMembershipCommandError("OPERATION_ID_REQUIRED", "operation_id is required for family membership mutations.");
  }
  if (!input.actorCharacterId) {
    throw new FamilyMembershipCommandError("FAMILY_ACTOR_REQUIRED", "Actor character id is required for family membership mutations.");
  }
  const key = familyMembershipOperationKey(input.actorCharacterId, input.operationType, input.operationId);
  const stored = input.store?.get(key);
  if (stored) {
    if (stored.requestHash !== input.requestHash) {
      throw new FamilyMembershipCommandError("IDEMPOTENCY_MISMATCH", "operation_id was already used with a different payload.");
    }
    return markReplayed(stored.result);
  }
  const result = input.build({
    key,
    operationType: input.operationType,
    operationId: input.operationId,
    requestHash: input.requestHash,
    replayed: false
  });
  input.store?.set({ key, requestHash: input.requestHash, result });
  return result;
}

function assertActorMatchesMember(actorCharacterId: string, member: FamilyMemberRecord): void {
  if (actorCharacterId !== member.characterId) {
    throw new FamilyMembershipCommandError("FAMILY_ACTOR_NOT_MEMBER", "Only the family member can operate their leave request.");
  }
}

function nextRevision(currentRevision: bigint | undefined): string {
  return ((currentRevision ?? 0n) + 1n).toString();
}

function stableHash(value: string): string {
  let hash = 2_166_136_261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0).toString(16);
}

function markReplayed<TResult extends FamilyMembershipResultBase>(result: TResult): TResult {
  return {
    ...result,
    idempotency: {
      ...result.idempotency,
      replayed: true
    }
  };
}
