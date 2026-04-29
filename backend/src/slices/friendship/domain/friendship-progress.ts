export const friendshipRequiredPublicGladeMessagesPerCharacter = 10;

export type FriendshipProgressConversationKind = "public_glade" | "private_whisper" | "district" | "congress";

export type FriendshipProgressButtonState = "locked" | "progress_unlocked";

export interface FriendshipProgressMessageInput {
  readonly sourceSlice: "glade-chat";
  readonly conversationKind: FriendshipProgressConversationKind;
  readonly chatId: string;
  readonly messageId: string;
  readonly authorCharacterId: string;
  readonly occurredAt: Date;
}

export interface FriendshipChatProgress {
  readonly chatId: string;
  readonly firstCharacterMessageCount: number;
  readonly secondCharacterMessageCount: number;
  readonly firstCharacterPassed: boolean;
  readonly secondCharacterPassed: boolean;
  readonly unlocked: boolean;
}

export interface FriendshipProgressDecision {
  readonly firstCharacterId: string;
  readonly secondCharacterId: string;
  readonly requiredMessagesPerCharacter: number;
  readonly buttonState: FriendshipProgressButtonState;
  readonly unlocked: boolean;
  readonly eligibleChatId: string | null;
  readonly chatProgress: readonly FriendshipChatProgress[];
}

export class FriendshipProgressDomainError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "FriendshipProgressDomainError";
  }
}

export function evaluateFriendshipProgress(input: {
  readonly firstCharacterId: string;
  readonly secondCharacterId: string;
  readonly messages: readonly FriendshipProgressMessageInput[];
  readonly requiredMessagesPerCharacter?: number;
}): FriendshipProgressDecision {
  assertOpaqueId(input.firstCharacterId, "FRIENDSHIP_CHARACTER_REQUIRED", "First character id is required.");
  assertOpaqueId(input.secondCharacterId, "FRIENDSHIP_CHARACTER_REQUIRED", "Second character id is required.");
  if (input.firstCharacterId === input.secondCharacterId) {
    throw new FriendshipProgressDomainError("FRIENDSHIP_PAIR_INVALID", "Friendship progress requires two different characters.");
  }

  const requiredMessagesPerCharacter = input.requiredMessagesPerCharacter ?? friendshipRequiredPublicGladeMessagesPerCharacter;
  if (!Number.isInteger(requiredMessagesPerCharacter) || requiredMessagesPerCharacter <= 0) {
    throw new FriendshipProgressDomainError("FRIENDSHIP_PROGRESS_THRESHOLD_INVALID", "Progress threshold must be a positive integer.");
  }

  const countsByChatId = new Map<string, { firstMessageIds: Set<string>; secondMessageIds: Set<string> }>();
  for (const message of input.messages) {
    assertMessageShape(message);
    if (message.conversationKind !== "public_glade") {
      continue;
    }

    let progress = countsByChatId.get(message.chatId);
    if (!progress) {
      progress = { firstMessageIds: new Set<string>(), secondMessageIds: new Set<string>() };
      countsByChatId.set(message.chatId, progress);
    }

    if (message.authorCharacterId === input.firstCharacterId) {
      progress.firstMessageIds.add(message.messageId);
    } else if (message.authorCharacterId === input.secondCharacterId) {
      progress.secondMessageIds.add(message.messageId);
    }
  }

  const chatProgress = [...countsByChatId.entries()]
    .map(([chatId, progress]) => {
      const firstCharacterMessageCount = progress.firstMessageIds.size;
      const secondCharacterMessageCount = progress.secondMessageIds.size;
      const firstCharacterPassed = firstCharacterMessageCount >= requiredMessagesPerCharacter;
      const secondCharacterPassed = secondCharacterMessageCount >= requiredMessagesPerCharacter;
      return {
        chatId,
        firstCharacterMessageCount,
        secondCharacterMessageCount,
        firstCharacterPassed,
        secondCharacterPassed,
        unlocked: firstCharacterPassed && secondCharacterPassed
      };
    })
    .sort((left, right) => left.chatId.localeCompare(right.chatId));

  const eligibleChatId = chatProgress.find((progress) => progress.unlocked)?.chatId ?? null;
  return {
    firstCharacterId: input.firstCharacterId,
    secondCharacterId: input.secondCharacterId,
    requiredMessagesPerCharacter,
    buttonState: eligibleChatId ? "progress_unlocked" : "locked",
    unlocked: eligibleChatId !== null,
    eligibleChatId,
    chatProgress
  };
}

function assertMessageShape(message: FriendshipProgressMessageInput): void {
  if (message.sourceSlice !== "glade-chat") {
    throw new FriendshipProgressDomainError("FRIENDSHIP_PROGRESS_SOURCE_INVALID", "Friendship progress accepts only glade-chat inputs.");
  }
  assertOpaqueId(message.chatId, "FRIENDSHIP_PROGRESS_CHAT_REQUIRED", "Progress chat id is required.");
  assertOpaqueId(message.messageId, "FRIENDSHIP_PROGRESS_MESSAGE_REQUIRED", "Progress message id is required.");
  assertOpaqueId(message.authorCharacterId, "FRIENDSHIP_PROGRESS_AUTHOR_REQUIRED", "Progress author character id is required.");
  if (!Number.isFinite(message.occurredAt.getTime())) {
    throw new FriendshipProgressDomainError("FRIENDSHIP_PROGRESS_TIMESTAMP_INVALID", "Progress message timestamp must be valid.");
  }
}

function assertOpaqueId(value: string, code: string, message: string): void {
  if (!value) {
    throw new FriendshipProgressDomainError(code, message);
  }
}
