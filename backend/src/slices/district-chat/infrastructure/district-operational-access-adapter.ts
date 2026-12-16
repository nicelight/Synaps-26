import type {
  AdminChatSearchMessageRecord,
  AdminChatSearchRepository
} from "../../admin-geo-and-roles/index.js";
import type {
  ModerationContextMessageRecord,
  ModerationContextMessagesAdapter
} from "../../moderation-and-safety/index.js";
import type { DistrictChatMessage } from "../application/district-message-command.js";

export interface DistrictOperationalMessageRecord extends DistrictChatMessage {
  readonly authorPublicNickname?: string | null;
  readonly deletedForUsers?: boolean;
  readonly retainedByHold?: boolean;
  readonly physicallyDeleted?: boolean;
}

export function toAdminChatSearchDistrictMessageRecord(message: DistrictOperationalMessageRecord): AdminChatSearchMessageRecord {
  return {
    conversationType: "district",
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

export function createDistrictAdminChatSearchRepository(messages: readonly DistrictOperationalMessageRecord[]): AdminChatSearchRepository {
  const records = messages.map(toAdminChatSearchDistrictMessageRecord).sort(compareAdminMessages);
  return {
    listMessages: ({ conversationTypes, from, to }) => {
      if (!conversationTypes.includes("district")) {
        return [];
      }
      return records.filter((message) => isInsideWindow(message.createdAt, from, to));
    }
  };
}

export function createDistrictModerationContextMessagesAdapter(messages: readonly DistrictOperationalMessageRecord[]): ModerationContextMessagesAdapter {
  const records = messages.map(toModerationContextDistrictMessageRecord).sort(compareModerationMessages);
  return {
    conversationType: "district",
    listMessages: ({ conversationId, from, to, limit }) => records
      .filter((message) => message.conversationId === conversationId)
      .filter((message) => isInsideWindow(message.createdAt, from, to))
      .slice(0, limit)
  };
}

function toModerationContextDistrictMessageRecord(message: DistrictOperationalMessageRecord): ModerationContextMessageRecord {
  return {
    conversationType: "district",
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
