export const congressTextMessageMaxLength = 4096;

export type CongressFamilyState = "active" | "archived";
export type CongressMemberState = "active" | "leave_requested" | "left";
export type CongressElderState = "active" | "removed";
export type CongressMessageType = "text";

export interface CongressFamilyRecord {
  readonly familyId: string;
  readonly state: CongressFamilyState;
}

export interface CongressMemberRecord {
  readonly familyId: string;
  readonly characterId: string;
  readonly state: CongressMemberState;
}

export interface CongressElderRecord {
  readonly familyId: string;
  readonly characterId: string;
  readonly state: CongressElderState;
}

export interface CongressChatRecord {
  readonly chatId: string;
  readonly familyId: string;
  readonly createdAt: Date;
}

export interface CongressMessageRecord {
  readonly familyId: string;
  readonly chatId: string;
  readonly messageId: string;
  readonly authorCharacterId: string;
  readonly messageType: CongressMessageType;
  readonly body: string;
  readonly createdAt: Date;
}

export class CongressChatDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "CongressChatDomainError";
  }
}

export function createPersistentCongressChat(input: {
  readonly chatId: string;
  readonly family: CongressFamilyRecord;
  readonly createdAt: Date;
}): CongressChatRecord {
  assertOpaqueId(input.chatId, "CONGRESS_CHAT_ID_REQUIRED", "Congress chat id is required.");
  assertActiveFamily(input.family);
  assertValidDate(input.createdAt, "CONGRESS_CHAT_TIME_INVALID", "Congress chat creation time must be valid.");
  return {
    chatId: input.chatId,
    familyId: input.family.familyId,
    createdAt: new Date(input.createdAt.getTime())
  };
}

export function assertCanAccessCongress(input: {
  readonly family: CongressFamilyRecord | null;
  readonly member: CongressMemberRecord | null;
  readonly elder: CongressElderRecord | null;
  readonly actorCharacterId: string | null;
}): void {
  if (!input.actorCharacterId) {
    throw new CongressChatDomainError("FAMILY_MEMBERSHIP_REQUIRED", "Congress access requires a family member actor.");
  }
  if (!input.family || input.family.state !== "active") {
    throw new CongressChatDomainError("CONGRESS_ACCESS_DENIED", "Congress access is available only for active families.");
  }
  if (!input.member || input.member.familyId !== input.family.familyId || input.member.characterId !== input.actorCharacterId || input.member.state !== "active") {
    throw new CongressChatDomainError("FAMILY_MEMBERSHIP_REQUIRED", "Congress access requires active family membership.");
  }
  if (!input.elder || input.elder.familyId !== input.family.familyId || input.elder.characterId !== input.actorCharacterId || input.elder.state !== "active") {
    throw new CongressChatDomainError("CONGRESS_ACCESS_DENIED", "Congress access requires an active family elder.");
  }
}

export function createCongressMessage(input: {
  readonly chat: CongressChatRecord;
  readonly family: CongressFamilyRecord;
  readonly member: CongressMemberRecord | null;
  readonly elder: CongressElderRecord | null;
  readonly actorCharacterId: string;
  readonly messageId: string;
  readonly messageType: CongressMessageType;
  readonly body: string;
  readonly createdAt: Date;
}): CongressMessageRecord {
  assertCanAccessCongress({
    family: input.family,
    member: input.member,
    elder: input.elder,
    actorCharacterId: input.actorCharacterId
  });
  if (input.chat.familyId !== input.family.familyId) {
    throw new CongressChatDomainError("CONGRESS_ACCESS_DENIED", "Congress chat does not belong to this family.");
  }
  assertOpaqueId(input.messageId, "CONGRESS_MESSAGE_ID_REQUIRED", "Congress message id is required.");
  if (input.messageType !== "text") {
    throw new CongressChatDomainError("CONGRESS_MESSAGE_TYPE_INVALID", "Congress chat supports text messages in MVP.");
  }
  if (input.body.trim() === "") {
    throw new CongressChatDomainError("CONGRESS_MESSAGE_BODY_REQUIRED", "Congress message body is required.");
  }
  if (input.body.length > congressTextMessageMaxLength) {
    throw new CongressChatDomainError("CONGRESS_MESSAGE_TOO_LONG", "Congress message body is too long.");
  }
  assertValidDate(input.createdAt, "CONGRESS_MESSAGE_TIME_INVALID", "Congress message time must be valid.");
  return {
    familyId: input.family.familyId,
    chatId: input.chat.chatId,
    messageId: input.messageId,
    authorCharacterId: input.actorCharacterId,
    messageType: input.messageType,
    body: input.body,
    createdAt: new Date(input.createdAt.getTime())
  };
}

export function visibleCongressMessages(input: {
  readonly family: CongressFamilyRecord | null;
  readonly member: CongressMemberRecord | null;
  readonly elder: CongressElderRecord | null;
  readonly actorCharacterId: string | null;
  readonly messages: readonly CongressMessageRecord[];
}): readonly CongressMessageRecord[] {
  assertCanAccessCongress(input);
  return input.messages.filter((message) => message.familyId === input.family?.familyId);
}

function assertActiveFamily(family: CongressFamilyRecord): void {
  assertOpaqueId(family.familyId, "FAMILY_ID_REQUIRED", "Family id is required.");
  if (family.state !== "active") {
    throw new CongressChatDomainError("CONGRESS_ACCESS_DENIED", "Congress requires an active family.");
  }
}

function assertOpaqueId(value: string, code: string, message: string): void {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new CongressChatDomainError(code, message);
  }
}

function assertValidDate(value: Date, code: string, message: string): void {
  if (!Number.isFinite(value.getTime())) {
    throw new CongressChatDomainError(code, message);
  }
}
