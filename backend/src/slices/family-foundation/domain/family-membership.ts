export const familyLeaveDurationMs = 7 * 24 * 60 * 60 * 1000;

export type FamilyMemberState = "active" | "leave_requested" | "left";
export type FamilyElderState = "active" | "removed";
export type FamilyInviteState = "pending" | "accepted" | "rejected" | "expired";

export interface FamilyMemberRecord {
  readonly familyId: string;
  readonly characterId: string;
  readonly state: FamilyMemberState;
  readonly joinedAt: Date;
  readonly leaveRequestedAt?: Date | null;
  readonly leaveAfter?: Date | null;
  readonly leaveCancelledAt?: Date | null;
  readonly leftAt?: Date | null;
}

export interface FamilyElderRecord {
  readonly familyId: string;
  readonly characterId: string;
  readonly state: FamilyElderState;
}

export interface FamilyInviteRecord {
  readonly inviteId: string;
  readonly familyId: string;
  readonly invitedCharacterId: string;
  readonly invitedByCharacterId: string;
  readonly state: FamilyInviteState;
  readonly createdAt: Date;
  readonly expiresAt?: Date | null;
  readonly respondedAt?: Date | null;
}

export class FamilyMembershipDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FamilyMembershipDomainError";
  }
}

export function createFamilyInvite(input: {
  readonly inviteId: string;
  readonly familyId: string;
  readonly invitedByCharacterId: string;
  readonly invitedCharacterId: string;
  readonly inviterMember: FamilyMemberRecord | null;
  readonly inviterElder: FamilyElderRecord | null;
  readonly existingInvite?: FamilyInviteRecord | null;
  readonly invitedMember?: FamilyMemberRecord | null;
  readonly now: Date;
  readonly expiresAt?: Date | null;
}): FamilyInviteRecord {
  assertOpaqueId(input.inviteId, "FAMILY_INVITE_ID_REQUIRED", "Family invite id is required.");
  assertOpaqueId(input.familyId, "FAMILY_ID_REQUIRED", "Family id is required.");
  assertOpaqueId(input.invitedByCharacterId, "FAMILY_INVITER_REQUIRED", "Inviter character id is required.");
  assertOpaqueId(input.invitedCharacterId, "FAMILY_INVITED_CHARACTER_REQUIRED", "Invited character id is required.");
  assertValidDate(input.now, "FAMILY_INVITE_TIME_INVALID", "Family invite time must be valid.");
  if (input.invitedByCharacterId === input.invitedCharacterId) {
    throw new FamilyMembershipDomainError("FAMILY_INVITE_SELF_DENIED", "A character cannot invite themselves.");
  }
  assertActiveMember(input.inviterMember, input.familyId, input.invitedByCharacterId, "FAMILY_INVITER_NOT_ACTIVE_MEMBER");
  assertActiveElder(input.inviterElder, input.familyId, input.invitedByCharacterId, "FAMILY_INVITER_NOT_ACTIVE_ELDER");
  assertCanJoinFamily(input.invitedMember);
  if (input.existingInvite && currentInviteState(input.existingInvite, input.now) === "pending") {
    throw new FamilyMembershipDomainError("FAMILY_INVITE_ALREADY_PENDING", "A pending family invite already exists for this character.");
  }
  if (input.expiresAt !== null && input.expiresAt !== undefined) {
    assertValidDate(input.expiresAt, "FAMILY_INVITE_EXPIRY_INVALID", "Family invite expiry must be valid.");
    if (input.expiresAt.getTime() <= input.now.getTime()) {
      throw new FamilyMembershipDomainError("FAMILY_INVITE_EXPIRY_INVALID", "Family invite expiry must be in the future.");
    }
  }
  return {
    inviteId: input.inviteId,
    familyId: input.familyId,
    invitedCharacterId: input.invitedCharacterId,
    invitedByCharacterId: input.invitedByCharacterId,
    state: "pending",
    createdAt: new Date(input.now.getTime()),
    expiresAt: input.expiresAt ? new Date(input.expiresAt.getTime()) : null,
    respondedAt: null
  };
}

export function acceptFamilyInvite(input: {
  readonly invite: FamilyInviteRecord;
  readonly actorCharacterId: string;
  readonly existingMember?: FamilyMemberRecord | null;
  readonly now: Date;
}): { readonly invite: FamilyInviteRecord; readonly member: FamilyMemberRecord } {
  assertInviteActor(input.invite, input.actorCharacterId);
  assertPendingInvite(input.invite, input.now);
  assertCanJoinFamily(input.existingMember);
  return {
    invite: { ...input.invite, state: "accepted", respondedAt: new Date(input.now.getTime()) },
    member: {
      familyId: input.invite.familyId,
      characterId: input.actorCharacterId,
      state: "active",
      joinedAt: new Date(input.now.getTime()),
      leaveRequestedAt: null,
      leaveAfter: null,
      leaveCancelledAt: null,
      leftAt: null
    }
  };
}

export function rejectFamilyInvite(input: {
  readonly invite: FamilyInviteRecord;
  readonly actorCharacterId: string;
  readonly now: Date;
}): FamilyInviteRecord {
  assertInviteActor(input.invite, input.actorCharacterId);
  assertPendingInvite(input.invite, input.now);
  return { ...input.invite, state: "rejected", respondedAt: new Date(input.now.getTime()) };
}

export function expireFamilyInvite(input: { readonly invite: FamilyInviteRecord; readonly now: Date }): FamilyInviteRecord {
  assertValidDate(input.now, "FAMILY_INVITE_TIME_INVALID", "Family invite time must be valid.");
  if (input.invite.state !== "pending") {
    throw new FamilyMembershipDomainError("FAMILY_INVITE_NOT_PENDING", "Family invite is not pending.");
  }
  if (!input.invite.expiresAt || input.now.getTime() < input.invite.expiresAt.getTime()) {
    throw new FamilyMembershipDomainError("FAMILY_INVITE_NOT_EXPIRED", "Family invite has not expired yet.");
  }
  return { ...input.invite, state: "expired", respondedAt: new Date(input.now.getTime()) };
}

export function requestFamilyLeave(input: {
  readonly member: FamilyMemberRecord;
  readonly activeElder?: FamilyElderRecord | null;
  readonly now: Date;
}): FamilyMemberRecord {
  assertActiveMember(input.member, input.member.familyId, input.member.characterId, "FAMILY_MEMBER_NOT_ACTIVE");
  if (input.activeElder?.state === "active") {
    throw new FamilyMembershipDomainError("FAMILY_ACTIVE_ELDER_LEAVE_DENIED", "Active elders must be removed from council before leaving.");
  }
  const leaveAfter = new Date(input.now.getTime() + familyLeaveDurationMs);
  return {
    ...input.member,
    state: "leave_requested",
    leaveRequestedAt: new Date(input.now.getTime()),
    leaveAfter,
    leaveCancelledAt: null,
    leftAt: null
  };
}

export function cancelFamilyLeave(input: { readonly member: FamilyMemberRecord; readonly now: Date }): FamilyMemberRecord {
  if (input.member.state !== "leave_requested" || !input.member.leaveAfter) {
    throw new FamilyMembershipDomainError("FAMILY_LEAVE_REQUEST_NOT_ACTIVE", "Family leave request is not active.");
  }
  if (input.now.getTime() >= input.member.leaveAfter.getTime()) {
    throw new FamilyMembershipDomainError("FAMILY_LEAVE_CANCEL_TOO_LATE", "Family leave request can no longer be cancelled.");
  }
  return {
    ...input.member,
    state: "active",
    leaveCancelledAt: new Date(input.now.getTime()),
    leaveRequestedAt: null,
    leaveAfter: null,
    leftAt: null
  };
}

export function completeFamilyLeave(input: { readonly member: FamilyMemberRecord; readonly now: Date }): FamilyMemberRecord {
  if (input.member.state === "left") {
    return input.member;
  }
  if (input.member.state !== "leave_requested" || !input.member.leaveAfter) {
    throw new FamilyMembershipDomainError("FAMILY_LEAVE_REQUEST_NOT_ACTIVE", "Family leave request is not active.");
  }
  if (input.now.getTime() < input.member.leaveAfter.getTime()) {
    throw new FamilyMembershipDomainError("FAMILY_LEAVE_NOT_READY", "Family leave countdown has not completed.");
  }
  return { ...input.member, state: "left", leftAt: new Date(input.now.getTime()) };
}

export function currentInviteState(invite: FamilyInviteRecord, now: Date): FamilyInviteState {
  if (invite.state === "pending" && invite.expiresAt && now.getTime() >= invite.expiresAt.getTime()) {
    return "expired";
  }
  return invite.state;
}

function assertCanJoinFamily(member: FamilyMemberRecord | null | undefined): void {
  if (member && member.state !== "left") {
    throw new FamilyMembershipDomainError("FAMILY_MEMBER_ALREADY_ACTIVE", "Character is already an active or leaving family member.");
  }
}

function assertInviteActor(invite: FamilyInviteRecord, actorCharacterId: string): void {
  assertOpaqueId(actorCharacterId, "FAMILY_INVITE_ACTOR_REQUIRED", "Invite actor character id is required.");
  if (invite.invitedCharacterId !== actorCharacterId) {
    throw new FamilyMembershipDomainError("FAMILY_INVITE_ACTOR_NOT_INVITED", "Only the invited character can answer the family invite.");
  }
}

function assertPendingInvite(invite: FamilyInviteRecord, now: Date): void {
  assertValidDate(now, "FAMILY_INVITE_TIME_INVALID", "Family invite time must be valid.");
  if (currentInviteState(invite, now) !== "pending") {
    throw new FamilyMembershipDomainError("FAMILY_INVITE_NOT_PENDING", "Family invite is not pending.");
  }
}

function assertActiveMember(member: FamilyMemberRecord | null | undefined, familyId: string, characterId: string, code: string): void {
  if (!member || member.familyId !== familyId || member.characterId !== characterId || member.state !== "active") {
    throw new FamilyMembershipDomainError(code, "Character must be an active family member.");
  }
}

function assertActiveElder(elder: FamilyElderRecord | null | undefined, familyId: string, characterId: string, code: string): void {
  if (!elder || elder.familyId !== familyId || elder.characterId !== characterId || elder.state !== "active") {
    throw new FamilyMembershipDomainError(code, "Character must be an active family elder.");
  }
}

function assertOpaqueId(value: string, code: string, message: string): void {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new FamilyMembershipDomainError(code, message);
  }
}

function assertValidDate(value: Date, code: string, message: string): void {
  if (!Number.isFinite(value.getTime())) {
    throw new FamilyMembershipDomainError(code, message);
  }
}
