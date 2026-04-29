import {
  canReadGladeChat,
  type GladeLocationEvidence,
  type GladeParticipant,
  type GladeVisibilityDecision
} from "../domain/glade-visibility.js";

export interface GladeChatAccessRecord {
  readonly chatId: string;
  readonly participants: readonly GladeParticipant[];
}

export interface GladeChatAccessReadRepository {
  readonly findGladeChatById: (chatId: string) => GladeChatAccessRecord | null | Promise<GladeChatAccessRecord | null>;
}

export interface QueryGladeChatAccessResult {
  readonly chatId: string;
  readonly viewerCharacterId: string;
  readonly decision: GladeVisibilityDecision;
}

export class GladeChatAccessQueryError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "GladeChatAccessQueryError";
  }
}

export async function queryGladeChatAccess(input: {
  readonly chatId: string;
  readonly viewerCharacterId: string;
  readonly viewerLocationEvidence?: GladeLocationEvidence | null;
  readonly repository: GladeChatAccessReadRepository;
}): Promise<QueryGladeChatAccessResult> {
  if (!input.chatId) {
    throw new GladeChatAccessQueryError("GLADE_CHAT_ID_REQUIRED", "Glade chat id is required.");
  }
  if (!input.viewerCharacterId) {
    throw new GladeChatAccessQueryError("GLADE_VIEWER_REQUIRED", "Authorized viewer character is required.");
  }

  const chat = await input.repository.findGladeChatById(input.chatId);
  if (!chat) {
    throw new GladeChatAccessQueryError("GLADE_CHAT_NOT_FOUND", "Glade chat is not available.");
  }

  return {
    chatId: chat.chatId,
    viewerCharacterId: input.viewerCharacterId,
    decision: canReadGladeChat({
      viewerCharacterId: input.viewerCharacterId,
      viewerLocationEvidence: input.viewerLocationEvidence ?? null,
      participants: chat.participants
    })
  };
}
