import {
  activeDistrictsMissingChats,
  createPersistentDistrictChat,
  type DistrictChat,
  type DistrictForChat
} from "../domain/district-chat.js";

export interface DistrictChatIdFactory {
  createId(): string;
}

export interface DistrictChatRepository {
  listChats(): readonly DistrictChat[];
  ensureChatsForActiveDistricts(districts: readonly DistrictForChat[]): readonly DistrictChat[];
}

export function createInMemoryDistrictChatRepository(
  initialChats: readonly DistrictChat[],
  idFactory: DistrictChatIdFactory
): DistrictChatRepository {
  const chats = [...initialChats];

  return {
    listChats(): readonly DistrictChat[] {
      return [...chats];
    },
    ensureChatsForActiveDistricts(districts: readonly DistrictForChat[]): readonly DistrictChat[] {
      const created = activeDistrictsMissingChats(districts, chats).map((district) => createPersistentDistrictChat({
        ...district,
        chatId: idFactory.createId()
      }));
      chats.push(...created);
      return created;
    }
  };
}
