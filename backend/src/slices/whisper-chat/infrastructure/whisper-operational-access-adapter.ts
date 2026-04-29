import type {
  AdminChatSearchMessageRecord,
  AdminChatSearchRepository
} from "../../admin-geo-and-roles/index.js";
import type {
  ModerationContextMessageRecord,
  ModerationContextMessagesAdapter
} from "../../moderation-and-safety/index.js";

export interface WhisperOperationalMessageRecord {
  readonly whisperId: string;
  readonly messageId: string;
  readonly authorCharacterId: string;
  readonly authorPublicNickname?: string | null;
  readonly messageType: "text" | "media";
  readonly body?: string | null;
  readonly media?: {
    readonly mediaId: string;
    readonly mediaType: "image";
  } | null;
  readonly createdAt: Date;
  readonly expiresAt?: Date | null;
  readonly deletedForUsers?: boolean;
  readonly retainedByHold?: boolean;
  readonly physicallyDeleted?: boolean;
}

export function toAdminChatSearchWhisperMessageRecord(message: WhisperOperationalMessageRecord): AdminChatSearchMessageRecord {
  return {
    conversationType: "whisper",
    conversationId: message.whisperId,
    messageId: message.messageId,
    authorCharacterId: message.authorCharacterId,
    authorPublicNickname: message.authorPublicNickname ?? null,
    messageType: message.messageType,
    body: message.messageType === "text" ? message.body ?? null : null,
    previewText: message.messageType === "text" ? message.body ?? null : null,
    mediaType: message.media?.mediaType ?? null,
    mediaExpiresAt: message.expiresAt ?? null,
    createdAt: message.createdAt,
    deletedForUsers: message.deletedForUsers === true,
    retainedByHold: message.retainedByHold === true,
    physicallyDeleted: message.physicallyDeleted === true
  };
}

export function createWhisperAdminChatSearchRepository(messages: readonly WhisperOperationalMessageRecord[]): AdminChatSearchRepository {
  const records = messages.map(toAdminChatSearchWhisperMessageRecord).sort(compareAdminMessages);
  return {
    listMessages: ({ conversationTypes, from, to }) => {
      if (!conversationTypes.includes("whisper")) {
        return [];
      }
      return records.filter((message) => isInsideWindow(message.createdAt, from, to));
    }
  };
}

export function createWhisperModerationContextMessagesAdapter(messages: readonly WhisperOperationalMessageRecord[]): ModerationContextMessagesAdapter {
  const records = messages.map(toModerationContextWhisperMessageRecord).sort(compareModerationMessages);
  return {
    conversationType: "whisper",
    listMessages: ({ conversationId, from, to, limit }) => records
      .filter((message) => message.conversationId === conversationId)
      .filter((message) => isInsideWindow(message.createdAt, from, to))
      .slice(0, limit)
  };
}

function toModerationContextWhisperMessageRecord(message: WhisperOperationalMessageRecord): ModerationContextMessageRecord {
  return {
    conversationType: "whisper",
    conversationId: message.whisperId,
    messageId: message.messageId,
    authorCharacterId: message.authorCharacterId,
    authorPublicNickname: message.authorPublicNickname ?? null,
    messageType: message.messageType,
    body: message.messageType === "text" ? message.body ?? null : null,
    previewText: message.messageType === "text" ? message.body ?? null : null,
    mediaType: message.media?.mediaType ?? null,
    mediaExpiresAt: message.expiresAt ?? null,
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
