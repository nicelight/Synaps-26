import {
  assertOutboxEventDraftMatchesContract,
  type EventPayloadContract,
  type OutboxEventDraft,
  type OutboxEventPayload
} from "../../../platform/outbox/index.js";
import type { AccountRole } from "../../../platform/rbac/index.js";

export const adminOwningSlice = "admin-geo-and-roles";

const adminForbiddenFields = ["session_id", "sessionSecret", "accessToken", "admin_notes", "verified_location", "initData"] as const;

export const accountRolesUpdatedPayloadContract: EventPayloadContract = {
  eventType: "account.roles_updated",
  owningSlice: adminOwningSlice,
  eventGroup: "account.roles_updated",
  allowedPayloadFields: ["account_id", "role_labels", "permission_group_labels", "effective_at", "revision", "occurred_at"],
  forbiddenPayloadFieldNames: adminForbiddenFields,
  topicKeyPattern: /^admin:account:[A-Za-z0-9_-]+$/
} as const;

export const characterProfileUpdatedPayloadContract: EventPayloadContract = {
  eventType: "character.profile_updated",
  owningSlice: adminOwningSlice,
  eventGroup: "character.*",
  allowedPayloadFields: ["character_id", "public_nickname", "gender", "revision", "occurred_at"],
  forbiddenPayloadFieldNames: adminForbiddenFields,
  topicKeyPattern: /^character:[A-Za-z0-9_-]+:self$/
} as const;

export const characterEnlightenedUpdatedPayloadContract: EventPayloadContract = {
  eventType: "character.enlightened_updated",
  owningSlice: adminOwningSlice,
  eventGroup: "character.*",
  allowedPayloadFields: ["character_id", "enlightened", "revision", "occurred_at"],
  forbiddenPayloadFieldNames: adminForbiddenFields,
  topicKeyPattern: /^character:[A-Za-z0-9_-]+:self$/
} as const;

export const geoZoneCreatedPayloadContract: EventPayloadContract = {
  eventType: "geo_zone.created",
  owningSlice: adminOwningSlice,
  eventGroup: "geo_zone.*",
  allowedPayloadFields: ["geo_zone_id", "geo_zone_kind", "city_id", "state", "revision", "occurred_at"],
  forbiddenPayloadFieldNames: adminForbiddenFields,
  topicKeyPattern: /^admin:geo$/
} as const;

export const geoZoneUpdatedPayloadContract: EventPayloadContract = {
  ...geoZoneCreatedPayloadContract,
  eventType: "geo_zone.updated"
} as const;

export const districtCreatedPayloadContract: EventPayloadContract = {
  eventType: "district.created",
  owningSlice: adminOwningSlice,
  eventGroup: "district.*",
  allowedPayloadFields: ["district_id", "geo_zone_id", "city_id", "public_name", "state", "revision", "occurred_at"],
  forbiddenPayloadFieldNames: adminForbiddenFields,
  topicKeyPattern: /^admin:geo$/
} as const;

export const districtUpdatedPayloadContract: EventPayloadContract = {
  ...districtCreatedPayloadContract,
  eventType: "district.updated"
} as const;

export const spotCreatedPayloadContract: EventPayloadContract = {
  eventType: "spot.created",
  owningSlice: adminOwningSlice,
  eventGroup: "spot.*",
  allowedPayloadFields: ["spot_id", "geo_zone_id", "city_id", "district_id", "public_name", "spot_kind", "short_code", "state", "revision", "occurred_at"],
  forbiddenPayloadFieldNames: adminForbiddenFields,
  topicKeyPattern: /^admin:geo$/
} as const;

export const spotUpdatedPayloadContract: EventPayloadContract = {
  ...spotCreatedPayloadContract,
  eventType: "spot.updated"
} as const;

export const spotDisabledPayloadContract: EventPayloadContract = {
  ...spotCreatedPayloadContract,
  eventType: "spot.disabled"
} as const;

export type AdminOutboxDraft = OutboxEventDraft;

export interface AdminAuditEventDraft {
  readonly auditType: "account.roles_updated" | "admin.character.gender_updated" | "admin.character.enlightened_updated" | "admin.geo.city_mutated" | "admin.geo.district_mutated" | "admin.geo.spot_mutated";
  readonly actorAccountId: string;
  readonly actorCharacterId: string | null;
  readonly targetRef: string;
  readonly payload: Record<string, unknown>;
  readonly occurredAt: string;
}

export function createCharacterProfileUpdatedOutboxDraft(input: {
  readonly characterId: string;
  readonly gender: string;
  readonly publicNickname?: string | null;
  readonly revision: string;
  readonly occurredAt: Date;
}): AdminOutboxDraft {
  return assertAdminOutboxDraft({
    eventType: "character.profile_updated",
    eventGroup: "character.*",
    topicKey: `character:${input.characterId}:self`,
    payload: {
      character_id: input.characterId,
      public_nickname: input.publicNickname ?? null,
      gender: input.gender,
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, characterProfileUpdatedPayloadContract);
}

export function createCharacterEnlightenedUpdatedOutboxDraft(input: {
  readonly characterId: string;
  readonly enlightened: boolean;
  readonly revision: string;
  readonly occurredAt: Date;
}): AdminOutboxDraft {
  return assertAdminOutboxDraft({
    eventType: "character.enlightened_updated",
    eventGroup: "character.*",
    topicKey: `character:${input.characterId}:self`,
    payload: {
      character_id: input.characterId,
      enlightened: input.enlightened,
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, characterEnlightenedUpdatedPayloadContract);
}

export function createAccountRolesUpdatedOutboxDraft(input: {
  readonly accountId: string;
  readonly roles: readonly AccountRole[];
  readonly revision: string;
  readonly occurredAt: Date;
}): AdminOutboxDraft {
  return assertAdminOutboxDraft({
    eventType: "account.roles_updated",
    eventGroup: "account.roles_updated",
    topicKey: `admin:account:${input.accountId}`,
    payload: {
      account_id: input.accountId,
      role_labels: [...input.roles],
      permission_group_labels: permissionGroupsForRoles(input.roles),
      effective_at: input.occurredAt.toISOString(),
      revision: input.revision,
      occurred_at: input.occurredAt.toISOString()
    }
  }, accountRolesUpdatedPayloadContract);
}

export function createGeoOutboxDraft(input: {
  readonly eventType: "geo_zone.created" | "geo_zone.updated" | "district.created" | "district.updated" | "spot.created" | "spot.updated" | "spot.disabled";
  readonly payload: OutboxEventPayload;
}): AdminOutboxDraft {
  return assertAdminOutboxDraft({ eventType: input.eventType, eventGroup: eventGroupForGeoEvent(input.eventType), topicKey: "admin:geo", payload: input.payload }, contractForGeoEvent(input.eventType));
}

export function createAdminAuditDraft(input: {
  readonly auditType: AdminAuditEventDraft["auditType"];
  readonly actorAccountId: string;
  readonly actorCharacterId?: string | null;
  readonly targetRef: string;
  readonly payload: Record<string, unknown>;
  readonly occurredAt: Date;
}): AdminAuditEventDraft {
  return {
    auditType: input.auditType,
    actorAccountId: input.actorAccountId,
    actorCharacterId: input.actorCharacterId ?? null,
    targetRef: input.targetRef,
    payload: input.payload,
    occurredAt: input.occurredAt.toISOString()
  };
}

function permissionGroupsForRoles(roles: readonly AccountRole[]): readonly string[] {
  const groups = new Set<string>(["normal user"]);
  if (roles.includes("moderator")) {
    groups.add("moderator report reviewer");
  }
  if (roles.includes("geo_admin")) {
    groups.add("geo admin");
  }
  if (roles.includes("role_admin")) {
    groups.add("role admin");
  }
  if (roles.includes("admin")) {
    groups.add("geo admin");
    groups.add("role admin");
    groups.add("moderator report reviewer");
  }
  if (roles.includes("super_admin")) {
    groups.add("super admin/break-glass");
  }
  return [...groups];
}

function eventGroupForGeoEvent(eventType: string): "geo_zone.*" | "district.*" | "spot.*" {
  if (eventType.startsWith("district.")) {
    return "district.*";
  }
  if (eventType.startsWith("spot.")) {
    return "spot.*";
  }
  return "geo_zone.*";
}

function contractForGeoEvent(eventType: string): EventPayloadContract {
  if (eventType === "geo_zone.created") {
    return geoZoneCreatedPayloadContract;
  }
  if (eventType === "geo_zone.updated") {
    return geoZoneUpdatedPayloadContract;
  }
  if (eventType === "district.created") {
    return districtCreatedPayloadContract;
  }
  if (eventType === "district.updated") {
    return districtUpdatedPayloadContract;
  }
  if (eventType === "spot.created") {
    return spotCreatedPayloadContract;
  }
  if (eventType === "spot.updated") {
    return spotUpdatedPayloadContract;
  }
  return spotDisabledPayloadContract;
}

function assertAdminOutboxDraft(
  input: { readonly eventType: string; readonly eventGroup: string; readonly topicKey: string; readonly payload: OutboxEventPayload },
  contract: EventPayloadContract
): AdminOutboxDraft {
  const draft = {
    eventType: input.eventType,
    owningSlice: adminOwningSlice,
    eventGroup: input.eventGroup,
    topicKey: input.topicKey,
    payload: input.payload,
    producerSource: "admin-geo-and-roles.application"
  } as const;
  assertOutboxEventDraftMatchesContract(draft, contract);
  return draft;
}
