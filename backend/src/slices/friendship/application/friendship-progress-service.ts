import {
  evaluateFriendshipProgress,
  type FriendshipProgressDecision,
  type FriendshipProgressMessageInput
} from "../domain/friendship-progress.js";

export interface FriendshipProgressReadModel {
  readonly messages: readonly FriendshipProgressMessageInput[];
}

export interface FriendshipProgressReader {
  readonly findProgressMessagesForPair: (input: {
    readonly firstCharacterId: string;
    readonly secondCharacterId: string;
  }) => FriendshipProgressReadModel | Promise<FriendshipProgressReadModel>;
}

export interface QueryFriendshipProgressInput {
  readonly firstCharacterId: string;
  readonly secondCharacterId: string;
  readonly reader: FriendshipProgressReader;
}

export async function queryFriendshipProgress(input: QueryFriendshipProgressInput): Promise<FriendshipProgressDecision> {
  const readModel = await input.reader.findProgressMessagesForPair({
    firstCharacterId: input.firstCharacterId,
    secondCharacterId: input.secondCharacterId
  });
  return evaluateFriendshipProgress({
    firstCharacterId: input.firstCharacterId,
    secondCharacterId: input.secondCharacterId,
    messages: readModel.messages
  });
}

export function gladeMessageToFriendshipProgressInput(input: {
  readonly chatId: string;
  readonly messageId: string;
  readonly authorCharacterId: string;
  readonly occurredAt: Date;
  readonly isPublicGlade: boolean;
}): FriendshipProgressMessageInput | null {
  if (!input.isPublicGlade) {
    return null;
  }

  return {
    sourceSlice: "glade-chat",
    conversationKind: "public_glade",
    chatId: input.chatId,
    messageId: input.messageId,
    authorCharacterId: input.authorCharacterId,
    occurredAt: input.occurredAt
  };
}
