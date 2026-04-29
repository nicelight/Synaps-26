import {
  castFamilyVoteBallot,
  createFamilyVote,
  type FamilyBallotChoice,
  type FamilyGovernanceElderRecord,
  type FamilyGovernanceMemberRecord,
  type FamilyVoteDecisionType,
  type FamilyVoteRecord
} from "../domain/family-vote.js";
import {
  createFamilyVoteCastOutboxDraft,
  createFamilyVoteCreatedOutboxDraft,
  createFamilyVoteResolvedOutboxDraft,
  type FamilyGovernanceOutboxDraft
} from "./family-vote-events.js";

export const createFamilyVoteOperationType = "family.vote.create";
export const castFamilyVoteBallotOperationType = "family.vote.ballot.cast";

export interface FamilyVoteIdempotencyRecord<TResult> {
  readonly key: string;
  readonly requestHash: string;
  readonly result: TResult;
}

export interface FamilyVoteIdempotencyStore<TResult> {
  get(key: string): FamilyVoteIdempotencyRecord<TResult> | undefined;
  set(record: FamilyVoteIdempotencyRecord<TResult>): void;
}

interface FamilyVoteResultBase {
  readonly revision: string;
  readonly outboxEventDrafts: readonly FamilyGovernanceOutboxDraft[];
  readonly idempotency: {
    readonly key: string;
    readonly operationType: string;
    readonly operationId: string;
    readonly requestHash: string;
    readonly replayed: boolean;
  };
}

export interface CreateFamilyVoteCommand {
  readonly operation_id: string;
  readonly voteId: string;
  readonly familyId: string;
  readonly actorCharacterId: string;
  readonly decisionType: FamilyVoteDecisionType;
  readonly targetCharacterId?: string | null;
  readonly actorMember: FamilyGovernanceMemberRecord | null;
  readonly actorElder: FamilyGovernanceElderRecord | null;
  readonly familyMembers: readonly FamilyGovernanceMemberRecord[];
  readonly familyElders: readonly FamilyGovernanceElderRecord[];
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: FamilyVoteIdempotencyStore<CreateFamilyVoteResult>;
}

export interface CreateFamilyVoteResult extends FamilyVoteResultBase {
  readonly vote: FamilyVoteRecord;
}

export interface CastFamilyVoteBallotCommand {
  readonly operation_id: string;
  readonly actorCharacterId: string;
  readonly actorMember: FamilyGovernanceMemberRecord | null;
  readonly actorElder: FamilyGovernanceElderRecord | null;
  readonly vote: FamilyVoteRecord;
  readonly choice: FamilyBallotChoice;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: FamilyVoteIdempotencyStore<CastFamilyVoteBallotResult>;
}

export interface CastFamilyVoteBallotResult extends FamilyVoteResultBase {
  readonly vote: FamilyVoteRecord;
}

export class FamilyVoteCommandError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FamilyVoteCommandError";
  }
}

export function createFamilyVoteCommand(command: CreateFamilyVoteCommand): CreateFamilyVoteResult {
  return executeIdempotent({
    actorCharacterId: command.actorCharacterId,
    operationId: command.operation_id,
    operationType: createFamilyVoteOperationType,
    requestHash: stableHash(JSON.stringify({
      familyId: command.familyId,
      voteId: command.voteId,
      actorCharacterId: command.actorCharacterId,
      decisionType: command.decisionType,
      targetCharacterId: command.targetCharacterId ?? null
    })),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const vote = createFamilyVote({
        voteId: command.voteId,
        familyId: command.familyId,
        proposedByCharacterId: command.actorCharacterId,
        decisionType: command.decisionType,
        targetCharacterId: command.targetCharacterId,
        proposerMember: command.actorMember,
        proposerElder: command.actorElder,
        familyMembers: command.familyMembers,
        familyElders: command.familyElders,
        now: command.now
      });
      const revision = nextRevision(command.currentRevision);
      return {
        vote,
        revision,
        outboxEventDrafts: [createFamilyVoteCreatedOutboxDraft({ vote, revision, occurredAt: command.now })],
        idempotency
      };
    }
  });
}

export function castFamilyVoteBallotCommand(command: CastFamilyVoteBallotCommand): CastFamilyVoteBallotResult {
  return executeIdempotent({
    actorCharacterId: command.actorCharacterId,
    operationId: command.operation_id,
    operationType: castFamilyVoteBallotOperationType,
    requestHash: stableHash(JSON.stringify({
      voteId: command.vote.voteId,
      actorCharacterId: command.actorCharacterId,
      choice: command.choice
    })),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const decision = castFamilyVoteBallot({
        vote: command.vote,
        actorCharacterId: command.actorCharacterId,
        actorMember: command.actorMember,
        actorElder: command.actorElder,
        choice: command.choice,
        now: command.now
      });
      const revision = nextRevision(command.currentRevision);
      const ballot = decision.vote.ballots[decision.vote.ballots.length - 1];
      const drafts = [createFamilyVoteCastOutboxDraft({ vote: decision.vote, ballot, revision, occurredAt: command.now })];
      if (decision.stateChanged && (decision.vote.state === "approved" || decision.vote.state === "rejected")) {
        drafts.push(createFamilyVoteResolvedOutboxDraft({ vote: decision.vote, revision, occurredAt: command.now }));
      }
      return {
        vote: decision.vote,
        revision,
        outboxEventDrafts: drafts,
        idempotency
      };
    }
  });
}

export function createInMemoryFamilyVoteIdempotencyStore<TResult>(): FamilyVoteIdempotencyStore<TResult> {
  const records = new Map<string, FamilyVoteIdempotencyRecord<TResult>>();
  return {
    get: (key) => records.get(key),
    set: (record) => {
      records.set(record.key, record);
    }
  };
}

export function familyVoteOperationKey(characterId: string, operationType: string, operationId: string): string {
  return `${characterId}:${operationType}:${operationId}`;
}

function executeIdempotent<TResult extends FamilyVoteResultBase>(input: {
  readonly actorCharacterId: string;
  readonly operationId: string;
  readonly operationType: string;
  readonly requestHash: string;
  readonly store?: FamilyVoteIdempotencyStore<TResult>;
  readonly build: (idempotency: TResult["idempotency"]) => TResult;
}): TResult {
  if (!input.operationId) {
    throw new FamilyVoteCommandError("OPERATION_ID_REQUIRED", "operation_id is required for family governance mutations.");
  }
  if (!input.actorCharacterId) {
    throw new FamilyVoteCommandError("FAMILY_VOTE_ACTOR_REQUIRED", "Actor character id is required for family governance mutations.");
  }
  const key = familyVoteOperationKey(input.actorCharacterId, input.operationType, input.operationId);
  const stored = input.store?.get(key);
  if (stored) {
    if (stored.requestHash !== input.requestHash) {
      throw new FamilyVoteCommandError("IDEMPOTENCY_MISMATCH", "operation_id was already used with a different payload.");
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

function markReplayed<TResult extends FamilyVoteResultBase>(result: TResult): TResult {
  return {
    ...result,
    idempotency: {
      ...result.idempotency,
      replayed: true
    }
  };
}
