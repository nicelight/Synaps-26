import type {
  AdminChatSearchMessageRecord,
  AdminChatSearchRepository
} from "../../admin-geo-and-roles/index.js";
import type {
  ModerationContextMessageRecord,
  ModerationContextMessagesAdapter
} from "../../moderation-and-safety/index.js";
import type { GladeChatMessage } from "../domain/glade-messaging.js";

export interface GladeAdminSearchMessageRecord extends GladeChatMessage {
  readonly authorPublicNickname?: string | null;
  readonly deletedForUsers?: boolean;
  readonly retainedByHold?: boolean;
  readonly physicallyDeleted?: boolean;
}

export function toAdminChatSearchGladeMessageRecord(message: GladeAdminSearchMessageRecord): AdminChatSearchMessageRecord {
  return {
    conversationType: "glade",
    conversationId: message.chatId,
    messageId: message.messageId,
    authorCharacterId: message.authorCharacterId,
    authorPublicNickname: message.authorPublicNickname ?? null,
    messageType: message.messageType,
    body: message.messageType === "text" ? message.body : null,
    previewText: message.messageType === "text" ? message.body : null,
    mediaType: message.media?.mediaType ?? null,
    mediaExpiresAt: message.expiresAt,
    createdAt: message.createdAt,
    deletedForUsers: message.deletedForUsers === true,
    retainedByHold: message.retainedByHold === true,
    physicallyDeleted: message.physicallyDeleted === true
  };
}

export function createGladeAdminChatSearchRepository(messages: readonly GladeAdminSearchMessageRecord[]): AdminChatSearchRepository {
  const records = messages.map(toAdminChatSearchGladeMessageRecord);
  return {
    listMessages: ({ conversationTypes, from, to }) => {
      if (!conversationTypes.includes("glade")) {
        return [];
      }
      return records.filter((message) => isInsideWindow(message.createdAt, from, to));
    }
  };
}

export function createGladeModerationContextMessagesAdapter(messages: readonly GladeAdminSearchMessageRecord[]): ModerationContextMessagesAdapter {
  const records = messages.map(toModerationContextGladeMessageRecord).sort(compareMessages);
  return {
    conversationType: "glade",
    listMessages: ({ conversationId, from, to, limit }) => records
      .filter((message) => message.conversationId === conversationId)
      .filter((message) => isInsideWindow(message.createdAt, from, to))
      .slice(0, limit)
  };
}

function toModerationContextGladeMessageRecord(message: GladeAdminSearchMessageRecord): ModerationContextMessageRecord {
  return {
    conversationType: "glade",
    conversationId: message.chatId,
    messageId: message.messageId,
    authorCharacterId: message.authorCharacterId,
    authorPublicNickname: message.authorPublicNickname ?? null,
    messageType: message.messageType,
    body: message.messageType === "text" ? message.body : null,
    previewText: message.messageType === "text" ? message.body : null,
    mediaType: message.media?.mediaType ?? null,
    mediaExpiresAt: message.expiresAt,
    createdAt: message.createdAt,
    deletedForUsers: message.deletedForUsers === true
  };
}

function isInsideWindow(createdAt: Date, from: Date | null, to: Date | null): boolean {
  return (!from || createdAt.getTime() >= from.getTime()) && (!to || createdAt.getTime() <= to.getTime());
}

function compareMessages(left: ModerationContextMessageRecord, right: ModerationContextMessageRecord): number {
  const timeDiff = left.createdAt.getTime() - right.createdAt.getTime();
  return timeDiff !== 0 ? timeDiff : left.messageId.localeCompare(right.messageId);
}
