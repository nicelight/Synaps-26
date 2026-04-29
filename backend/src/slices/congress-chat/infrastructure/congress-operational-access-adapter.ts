import type {
  AdminChatSearchMessageRecord,
  AdminChatSearchRepository
} from "../../admin-geo-and-roles/index.js";
import type {
  ModerationContextMessageRecord,
  ModerationContextMessagesAdapter
} from "../../moderation-and-safety/index.js";
import type { CongressMessageRecord } from "../domain/congress-chat.js";

export interface CongressOperationalMessageRecord extends CongressMessageRecord {
  readonly authorPublicNickname?: string | null;
  readonly deletedForUsers?: boolean;
  readonly retainedByHold?: boolean;
  readonly physicallyDeleted?: boolean;
}

export function toAdminChatSearchCongressMessageRecord(message: CongressOperationalMessageRecord): AdminChatSearchMessageRecord {
  return {
    conversationType: "congress",
    conversationId: message.chatId,
    messageId: message.messageId,
    authorCharacterId: message.authorCharacterId,
    authorPublicNickname: message.authorPublicNickname ?? null,
    messageType: message.messageType,
    body: message.body,
    previewText: message.body,
    mediaType: null,
    mediaExpiresAt: null,
    createdAt: message.createdAt,
    deletedForUsers: message.deletedForUsers === true,
    retainedByHold: message.retainedByHold === true,
    physicallyDeleted: message.physicallyDeleted === true
  };
}

export function createCongressAdminChatSearchRepository(messages: readonly CongressOperationalMessageRecord[]): AdminChatSearchRepository {
  const records = messages.map(toAdminChatSearchCongressMessageRecord).sort(compareAdminMessages);
  return {
    listMessages: ({ conversationTypes, from, to }) => {
      if (!conversationTypes.includes("congress")) {
        return [];
      }
      return records.filter((message) => isInsideWindow(message.createdAt, from, to));
    }
  };
}

export function createCongressModerationContextMessagesAdapter(messages: readonly CongressOperationalMessageRecord[]): ModerationContextMessagesAdapter {
  const records = messages.map(toModerationContextCongressMessageRecord).sort(compareModerationMessages);
  return {
    conversationType: "congress",
    listMessages: ({ conversationId, from, to, limit }) => records
      .filter((message) => message.conversationId === conversationId)
      .filter((message) => isInsideWindow(message.createdAt, from, to))
      .slice(0, limit)
  };
}

function toModerationContextCongressMessageRecord(message: CongressOperationalMessageRecord): ModerationContextMessageRecord {
  return {
    conversationType: "congress",
    conversationId: message.chatId,
    messageId: message.messageId,
    authorCharacterId: message.authorCharacterId,
    authorPublicNickname: message.authorPublicNickname ?? null,
    messageType: message.messageType,
    body: message.body,
    previewText: message.body,
    mediaType: null,
    mediaExpiresAt: null,
    createdAt: message.createdAt,
    deletedForUsers: message.deletedForUsers === true
  };
}

function isInsideWindow(createdAt: Date, from: Date | null, to: Date | null): boolean {
  return (!from || createdAt.getTime() >= from.getTime()) && (!to || createdAt.getTime() <= to.getTime());
}

function compareAdminMessages(left: AdminChatSearchMessageRecord, right: AdminChatSearchMessageRecord): number {
  const timeDiff = left.createdAt.getTime() - right.createdAt.getTime();
  return timeDiff !== 0 ? timeDiff : left.messageId.localeCompare(right.messageId);
}

function compareModerationMessages(left: ModerationContextMessageRecord, right: ModerationContextMessageRecord): number {
  const timeDiff = left.createdAt.getTime() - right.createdAt.getTime();
  return timeDiff !== 0 ? timeDiff : left.messageId.localeCompare(right.messageId);
}
