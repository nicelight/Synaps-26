export type DistrictChatGeoZoneKind = "district" | "spot";
export type DistrictChatGeoZoneState = "active" | "disabled";

export interface DistrictForChat {
  readonly districtId: string;
  readonly geoZoneId: string;
  readonly geoZoneKind: DistrictChatGeoZoneKind;
  readonly geoZoneState: DistrictChatGeoZoneState;
}

export interface DistrictChat {
  readonly chatId: string;
  readonly districtId: string;
  readonly geoZoneId: string;
  readonly createdAt: Date;
}

export type DistrictChatDomainErrorCode =
  | "DISTRICT_CHAT_DISTRICT_ID_REQUIRED"
  | "DISTRICT_CHAT_GEO_ZONE_ID_REQUIRED"
  | "DISTRICT_CHAT_REQUIRES_DISTRICT_GEO_ZONE"
  | "DISTRICT_CHAT_REQUIRES_ACTIVE_DISTRICT";

export class DistrictChatDomainError extends Error {
  readonly code: DistrictChatDomainErrorCode;

  constructor(code: DistrictChatDomainErrorCode, message: string) {
    super(message);
    this.name = "DistrictChatDomainError";
    this.code = code;
  }
}

export function createPersistentDistrictChat(input: DistrictForChat & {
  readonly chatId: string;
  readonly createdAt?: Date;
}): DistrictChat {
  assertActiveDistrictGeoZone(input);
  return {
    chatId: input.chatId,
    districtId: input.districtId,
    geoZoneId: input.geoZoneId,
    createdAt: input.createdAt ?? new Date()
  };
}

export function activeDistrictsMissingChats(
  districts: readonly DistrictForChat[],
  chats: readonly Pick<DistrictChat, "districtId">[]
): readonly DistrictForChat[] {
  const districtsWithChat = new Set(chats.map((chat) => chat.districtId));
  return districts.filter((district) => {
    assertActiveDistrictGeoZone(district);
    return !districtsWithChat.has(district.districtId);
  });
}

export function assertEveryActiveDistrictHasChat(
  districts: readonly DistrictForChat[],
  chats: readonly Pick<DistrictChat, "districtId">[]
): void {
  const missing = activeDistrictsMissingChats(districts, chats);
  if (missing.length > 0) {
    throw new DistrictChatDomainError(
      "DISTRICT_CHAT_REQUIRES_ACTIVE_DISTRICT",
      "Every active district must have one persistent district chat."
    );
  }
}

export function assertActiveDistrictGeoZone(input: DistrictForChat): void {
  if (input.districtId.trim() === "") {
    throw new DistrictChatDomainError("DISTRICT_CHAT_DISTRICT_ID_REQUIRED", "District chat requires a district id.");
  }
  if (input.geoZoneId.trim() === "") {
    throw new DistrictChatDomainError("DISTRICT_CHAT_GEO_ZONE_ID_REQUIRED", "District chat requires a GeoZone id.");
  }
  if (input.geoZoneKind !== "district") {
    throw new DistrictChatDomainError(
      "DISTRICT_CHAT_REQUIRES_DISTRICT_GEO_ZONE",
      "District chat can be tied only to a district GeoZone."
    );
  }
  if (input.geoZoneState !== "active") {
    throw new DistrictChatDomainError(
      "DISTRICT_CHAT_REQUIRES_ACTIVE_DISTRICT",
      "Persistent district chat creation requires an active district."
    );
  }
}
