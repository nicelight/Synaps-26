import {
  assertSpotShortCode,
  validateDistrict,
  validateSpot,
  type DistrictGeometry,
  type GeoZoneState,
  type SpotGeometry,
  type SpotKind
} from "../../geo-zones-and-spots/index.js";
import { assertGenderAllowed, type CharacterGender } from "../../account-and-character-onboarding/index.js";
import { requirePermission, type AccountRole, type SessionRbacContext } from "../../../platform/rbac/index.js";
import {
  createAccountRolesUpdatedOutboxDraft,
  createAdminAuditDraft,
  createCharacterEnlightenedUpdatedOutboxDraft,
  createCharacterProfileUpdatedOutboxDraft,
  createGeoOutboxDraft,
  type AdminAuditEventDraft,
  type AdminOutboxDraft
} from "./admin-events.js";

export const updateAccountRolesOperationType = "admin.account.roles.update";
export const adminCharacterGenderOperationType = "admin.character.gender.update";
export const adminCharacterEnlightenedOperationType = "admin.character.enlightened.update";
export const adminGeoCityMutationOperationType = "admin.geo.city.mutate";
export const adminGeoDistrictMutationOperationType = "admin.geo.district.mutate";
export const adminGeoSpotMutationOperationType = "admin.geo.spot.mutate";

export interface UpdateAccountRolesRequest {
  readonly operation_id: string;
  readonly roles: readonly AccountRole[];
}

export interface AdminUpdateCharacterGenderRequest {
  readonly operation_id: string;
  readonly gender: CharacterGender;
  readonly public_nickname?: string | null;
}

export interface AdminSetCharacterEnlightenedRequest {
  readonly operation_id: string;
  readonly enlightened: boolean;
}

export interface AdminCityMutationRequest {
  readonly operation_id: string;
  readonly city_id: string;
  readonly public_name: string;
  readonly state?: GeoZoneState;
}

export interface AdminDistrictMutationRequest {
  readonly operation_id: string;
  readonly district_id: string;
  readonly geo_zone_id: string;
  readonly city_id: string;
  readonly public_name: string;
  readonly state: GeoZoneState;
  readonly disabled_at?: string | null;
  readonly geometry: DistrictGeometry;
}

export interface AdminSpotMutationRequest {
  readonly operation_id: string;
  readonly spot_id: string;
  readonly geo_zone_id: string;
  readonly city_id: string;
  readonly district_id?: string | null;
  readonly public_name: string;
  readonly spot_kind: SpotKind;
  readonly short_code: string;
  readonly state: GeoZoneState;
  readonly disabled_at?: string | null;
  readonly geometry: SpotGeometry;
}

interface IdempotencyResponse {
  readonly operation_id: string;
  readonly replayed: boolean;
}

interface AdminResultBase {
  readonly response: { readonly idempotency: IdempotencyResponse };
  readonly outboxEventDrafts: readonly AdminOutboxDraft[];
  readonly auditEventDrafts: readonly AdminAuditEventDraft[];
  readonly idempotency: {
    readonly key: string;
    readonly operationType: string;
    readonly operationId: string;
    readonly requestHash: string;
    readonly replayed: boolean;
  };
}

export interface AccountRolesResponse {
  readonly account: {
    readonly account_id: string;
    readonly roles: readonly AccountRole[];
    readonly revision: string;
  };
  readonly idempotency: IdempotencyResponse;
}

export interface AdminCharacterResponse {
  readonly character: {
    readonly character_id: string;
    readonly gender?: CharacterGender;
    readonly enlightened?: boolean;
    readonly revision: string;
  };
  readonly idempotency: IdempotencyResponse;
}

export interface AdminCharacterRecordView {
  readonly character_id: string;
  readonly nickname: string;
  readonly gender: CharacterGender;
  readonly avatar_url?: string | null;
  readonly enlightened?: boolean;
  readonly revision?: string;
}

export interface PublicCharacterProfileResponse {
  readonly character: {
    readonly character_id: string;
    readonly nickname: string;
    readonly gender: Exclude<CharacterGender, "bot"> | "system";
    readonly avatar_url: string | null;
    readonly revision: string | null;
  };
}

export interface AdminGeoMutationResponse {
  readonly geo: {
    readonly kind: "city" | "district" | "spot";
    readonly id: string;
    readonly geo_zone_id: string | null;
    readonly city_id: string | null;
    readonly district_id: string | null;
    readonly public_name: string;
    readonly state: GeoZoneState;
    readonly spot_kind: SpotKind | null;
    readonly short_code: string | null;
    readonly revision: string;
  };
  readonly idempotency: IdempotencyResponse;
}

export interface UpdateAccountRolesResult extends AdminResultBase {
  readonly accountId: string;
  readonly roles: readonly AccountRole[];
  readonly response: AccountRolesResponse;
}

export interface AdminCharacterMutationResult extends AdminResultBase {
  readonly characterId: string;
  readonly response: AdminCharacterResponse;
}

export interface AdminGeoMutationResult extends AdminResultBase {
  readonly response: AdminGeoMutationResponse;
}

export interface AdminIdempotencyRecord<TResult extends AdminResultBase> {
  readonly key: string;
  readonly requestHash: string;
  readonly result: TResult;
}

export interface AdminIdempotencyStore<TResult extends AdminResultBase> {
  get(key: string): AdminIdempotencyRecord<TResult> | undefined;
  set(record: AdminIdempotencyRecord<TResult>): void;
}

export class AdminCommandError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "AdminCommandError";
  }
}

export function updateAccountRolesCommand(command: {
  readonly actor: SessionRbacContext | null;
  readonly accountId: string;
  readonly request: UpdateAccountRolesRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<UpdateAccountRolesResult>;
}): UpdateAccountRolesResult {
  requirePermission(command.actor, "admin.role.update");
  const actor = requireSessionActor(command.actor);
  const roles = normalizeRoles(command.request.roles);
  assertRoleGrantAllowed(actor, roles);
  return executeIdempotent({
    actorId: actor.accountId,
    operationType: updateAccountRolesOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ accountId: command.accountId, request: { ...command.request, roles } }),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const revision = nextRevision(command.currentRevision);
      return {
        accountId: command.accountId,
        roles,
        response: {
          account: { account_id: command.accountId, roles, revision },
          idempotency: { operation_id: idempotency.operationId, replayed: idempotency.replayed }
        },
        outboxEventDrafts: [createAccountRolesUpdatedOutboxDraft({ accountId: command.accountId, roles, revision, occurredAt: command.now })],
        auditEventDrafts: [createAdminAuditDraft({
          auditType: "account.roles_updated",
          actorAccountId: actor.accountId,
          actorCharacterId: actor.characterId ?? null,
          targetRef: `account:${command.accountId}`,
          payload: { account_id: command.accountId, role_count: roles.length, roles },
          occurredAt: command.now
        })],
        idempotency
      };
    }
  });
}

export function adminUpdateCharacterGenderCommand(command: {
  readonly actor: SessionRbacContext | null;
  readonly characterId: string;
  readonly request: AdminUpdateCharacterGenderRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<AdminCharacterMutationResult>;
}): AdminCharacterMutationResult {
  requirePermission(command.actor, "admin.character.mutate");
  const actor = requireSessionActor(command.actor);
  assertGenderAllowed(command.request.gender, true);
  return executeIdempotent({
    actorId: actor.accountId,
    operationType: adminCharacterGenderOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ characterId: command.characterId, request: command.request }),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const revision = nextRevision(command.currentRevision);
      return {
        characterId: command.characterId,
        response: {
          character: { character_id: command.characterId, gender: command.request.gender, revision },
          idempotency: idempotencyResponse(idempotency)
        },
        outboxEventDrafts: [createCharacterProfileUpdatedOutboxDraft({ characterId: command.characterId, gender: command.request.gender, publicNickname: command.request.public_nickname ?? null, revision, occurredAt: command.now })],
        auditEventDrafts: [createAdminAuditDraft({
          auditType: "admin.character.gender_updated",
          actorAccountId: actor.accountId,
          actorCharacterId: actor.characterId ?? null,
          targetRef: `character:${command.characterId}`,
          payload: { character_id: command.characterId, gender: command.request.gender },
          occurredAt: command.now
        })],
        idempotency
      };
    }
  });
}

export function adminSetCharacterEnlightenedCommand(command: {
  readonly actor: SessionRbacContext | null;
  readonly characterId: string;
  readonly request: AdminSetCharacterEnlightenedRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<AdminCharacterMutationResult>;
}): AdminCharacterMutationResult {
  requirePermission(command.actor, "admin.character.mutate");
  const actor = requireSessionActor(command.actor);
  return executeIdempotent({
    actorId: actor.accountId,
    operationType: adminCharacterEnlightenedOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ characterId: command.characterId, request: command.request }),
    store: command.idempotencyStore,
    build: (idempotency) => {
      const revision = nextRevision(command.currentRevision);
      return {
        characterId: command.characterId,
        response: {
          character: { character_id: command.characterId, enlightened: command.request.enlightened, revision },
          idempotency: idempotencyResponse(idempotency)
        },
        outboxEventDrafts: [createCharacterEnlightenedUpdatedOutboxDraft({ characterId: command.characterId, enlightened: command.request.enlightened, revision, occurredAt: command.now })],
        auditEventDrafts: [createAdminAuditDraft({
          auditType: "admin.character.enlightened_updated",
          actorAccountId: actor.accountId,
          actorCharacterId: actor.characterId ?? null,
          targetRef: `character:${command.characterId}`,
          payload: { character_id: command.characterId, enlightened: command.request.enlightened },
          occurredAt: command.now
        })],
        idempotency
      };
    }
  });
}

export function adminMutateCityCommand(command: {
  readonly actor: SessionRbacContext | null;
  readonly mutation: "create" | "update" | "disable";
  readonly request: AdminCityMutationRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<AdminGeoMutationResult>;
}): AdminGeoMutationResult {
  requirePermission(command.actor, "admin.geo.mutate");
  const actor = requireSessionActor(command.actor);
  if (!command.request.public_name.trim()) {
    throw new AdminCommandError("GEO_NAME_REQUIRED", "Geo public name is required.");
  }
  return executeIdempotent({
    actorId: actor.accountId,
    operationType: adminGeoCityMutationOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ mutation: command.mutation, request: command.request }),
    store: command.idempotencyStore,
    build: (idempotency) => buildCityMutationResult({ actor, mutation: command.mutation, request: command.request, now: command.now, currentRevision: command.currentRevision, idempotency })
  });
}

export function adminMutateDistrictCommand(command: {
  readonly actor: SessionRbacContext | null;
  readonly mutation: "create" | "update" | "disable";
  readonly request: AdminDistrictMutationRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<AdminGeoMutationResult>;
}): AdminGeoMutationResult {
  requirePermission(command.actor, "admin.geo.mutate");
  const actor = requireSessionActor(command.actor);
  const request = normalizeDistrictMutationRequest(command.mutation, command.request);
  const disabledAt = parseOptionalDate(request.disabled_at);
  validateDistrict({ zoneKind: "district", state: request.state, disabledAt, geometry: request.geometry });
  return executeIdempotent({
    actorId: actor.accountId,
    operationType: adminGeoDistrictMutationOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ mutation: command.mutation, request }),
    store: command.idempotencyStore,
    build: (idempotency) => buildDistrictMutationResult({ actor, mutation: command.mutation, request, now: command.now, currentRevision: command.currentRevision, idempotency })
  });
}

export function adminMutateSpotCommand(command: {
  readonly actor: SessionRbacContext | null;
  readonly mutation: "create" | "update" | "disable";
  readonly request: AdminSpotMutationRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<AdminGeoMutationResult>;
}): AdminGeoMutationResult {
  requirePermission(command.actor, "admin.geo.mutate");
  const actor = requireSessionActor(command.actor);
  const request = normalizeSpotMutationRequest(command.mutation, command.request);
  const disabledAt = parseOptionalDate(request.disabled_at);
  validateSpot({ zoneKind: "spot", state: request.state, disabledAt, spotKind: request.spot_kind, shortCode: request.short_code, geometry: request.geometry });
  const shortCode = assertSpotShortCode(request.short_code);
  const normalizedRequest = { ...request, short_code: shortCode };
  return executeIdempotent({
    actorId: actor.accountId,
    operationType: adminGeoSpotMutationOperationType,
    operationId: command.request.operation_id,
    requestHash: stableHash({ mutation: command.mutation, request: normalizedRequest }),
    store: command.idempotencyStore,
    build: (idempotency) => buildSpotMutationResult({ actor, mutation: command.mutation, request: normalizedRequest, now: command.now, currentRevision: command.currentRevision, idempotency })
  });
}

export function createInMemoryAdminIdempotencyStore<TResult extends AdminResultBase>(): AdminIdempotencyStore<TResult> {
  const records = new Map<string, AdminIdempotencyRecord<TResult>>();
  return {
    get: (key) => records.get(key),
    set: (record) => {
      records.set(record.key, record);
    }
  };
}

export function toPublicCharacterProfileResponse(character: AdminCharacterRecordView): PublicCharacterProfileResponse {
  return {
    character: {
      character_id: character.character_id,
      nickname: character.nickname,
      gender: character.gender === "bot" ? "system" : character.gender,
      avatar_url: character.avatar_url ?? null,
      revision: character.revision ?? null
    }
  };
}

function buildCityMutationResult(input: {
  readonly actor: SessionRbacContext;
  readonly mutation: "create" | "update" | "disable";
  readonly request: AdminCityMutationRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotency: AdminResultBase["idempotency"];
}): AdminGeoMutationResult {
  const revision = nextRevision(input.currentRevision);
  const state = input.mutation === "disable" ? "disabled" : input.request.state ?? "active";
  return {
    response: {
      geo: { kind: "city", id: input.request.city_id, geo_zone_id: null, city_id: input.request.city_id, district_id: null, public_name: input.request.public_name.trim(), state, spot_kind: null, short_code: null, revision },
      idempotency: idempotencyResponse(input.idempotency)
    },
    outboxEventDrafts: [],
    auditEventDrafts: [createAdminAuditDraft({
      auditType: "admin.geo.city_mutated",
      actorAccountId: input.actor.accountId,
      actorCharacterId: input.actor.characterId ?? null,
      targetRef: `city:${input.request.city_id}`,
      payload: { city_id: input.request.city_id, mutation: input.mutation, state },
      occurredAt: input.now
    })],
    idempotency: input.idempotency
  };
}

function buildDistrictMutationResult(input: {
  readonly actor: SessionRbacContext;
  readonly mutation: "create" | "update" | "disable";
  readonly request: AdminDistrictMutationRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotency: AdminResultBase["idempotency"];
}): AdminGeoMutationResult {
  const revision = nextRevision(input.currentRevision);
  const eventType = input.mutation === "create" ? "district.created" : "district.updated";
  const geoEventType = input.mutation === "create" ? "geo_zone.created" : "geo_zone.updated";
  const response = {
    geo: { kind: "district" as const, id: input.request.district_id, geo_zone_id: input.request.geo_zone_id, city_id: input.request.city_id, district_id: input.request.district_id, public_name: input.request.public_name, state: input.request.state, spot_kind: null, short_code: null, revision },
    idempotency: idempotencyResponse(input.idempotency)
  };
  return {
    response,
    outboxEventDrafts: [
      createGeoOutboxDraft({ eventType: geoEventType, payload: { geo_zone_id: input.request.geo_zone_id, geo_zone_kind: "district", city_id: input.request.city_id, state: input.request.state, revision, occurred_at: input.now.toISOString() } }),
      createGeoOutboxDraft({ eventType, payload: { district_id: input.request.district_id, geo_zone_id: input.request.geo_zone_id, city_id: input.request.city_id, public_name: input.request.public_name, state: input.request.state, revision, occurred_at: input.now.toISOString() } })
    ],
    auditEventDrafts: [createAdminAuditDraft({
      auditType: "admin.geo.district_mutated",
      actorAccountId: input.actor.accountId,
      actorCharacterId: input.actor.characterId ?? null,
      targetRef: `district:${input.request.district_id}`,
      payload: { district_id: input.request.district_id, geo_zone_id: input.request.geo_zone_id, mutation: input.mutation, state: input.request.state, geometry_shape_type: input.request.geometry.shapeType },
      occurredAt: input.now
    })],
    idempotency: input.idempotency
  };
}

function buildSpotMutationResult(input: {
  readonly actor: SessionRbacContext;
  readonly mutation: "create" | "update" | "disable";
  readonly request: AdminSpotMutationRequest;
  readonly now: Date;
  readonly currentRevision?: bigint;
  readonly idempotency: AdminResultBase["idempotency"];
}): AdminGeoMutationResult {
  const revision = nextRevision(input.currentRevision);
  const eventType = input.mutation === "create" ? "spot.created" : input.mutation === "disable" ? "spot.disabled" : "spot.updated";
  const geoEventType = input.mutation === "create" ? "geo_zone.created" : "geo_zone.updated";
  const response = {
    geo: { kind: "spot" as const, id: input.request.spot_id, geo_zone_id: input.request.geo_zone_id, city_id: input.request.city_id, district_id: input.request.district_id ?? null, public_name: input.request.public_name, state: input.request.state, spot_kind: input.request.spot_kind, short_code: input.request.short_code, revision },
    idempotency: idempotencyResponse(input.idempotency)
  };
  return {
    response,
    outboxEventDrafts: [
      createGeoOutboxDraft({ eventType: geoEventType, payload: { geo_zone_id: input.request.geo_zone_id, geo_zone_kind: "spot", city_id: input.request.city_id, state: input.request.state, revision, occurred_at: input.now.toISOString() } }),
      createGeoOutboxDraft({ eventType, payload: { spot_id: input.request.spot_id, geo_zone_id: input.request.geo_zone_id, city_id: input.request.city_id, district_id: input.request.district_id ?? null, public_name: input.request.public_name, spot_kind: input.request.spot_kind, short_code: input.request.short_code, state: input.request.state, revision, occurred_at: input.now.toISOString() } })
    ],
    auditEventDrafts: [createAdminAuditDraft({
      auditType: "admin.geo.spot_mutated",
      actorAccountId: input.actor.accountId,
      actorCharacterId: input.actor.characterId ?? null,
      targetRef: `spot:${input.request.spot_id}`,
      payload: { spot_id: input.request.spot_id, geo_zone_id: input.request.geo_zone_id, mutation: input.mutation, state: input.request.state, spot_kind: input.request.spot_kind, short_code: input.request.short_code, geometry_shape_type: input.request.geometry.shapeType },
      occurredAt: input.now
    })],
    idempotency: input.idempotency
  };
}

function executeIdempotent<TResult extends AdminResultBase>(input: {
  readonly actorId: string;
  readonly operationType: string;
  readonly operationId: string;
  readonly requestHash: string;
  readonly store?: AdminIdempotencyStore<TResult>;
  readonly build: (idempotency: TResult["idempotency"]) => TResult;
}): TResult {
  if (!input.operationId) {
    throw new AdminCommandError("OPERATION_ID_REQUIRED", "operation_id is required for admin mutations.");
  }
  const key = `${input.actorId}:${input.operationType}:${input.operationId}`;
  const stored = input.store?.get(key);
  if (stored) {
    if (stored.requestHash !== input.requestHash) {
      throw new AdminCommandError("IDEMPOTENCY_MISMATCH", "operation_id was already used with a different payload.");
    }
    return markReplayed(stored.result);
  }
  const result = input.build({ key, operationType: input.operationType, operationId: input.operationId, requestHash: input.requestHash, replayed: false });
  input.store?.set({ key, requestHash: input.requestHash, result });
  return result;
}

function normalizeRoles(roles: readonly AccountRole[]): readonly AccountRole[] {
  const validRoles: readonly AccountRole[] = ["user", "moderator", "geo_admin", "role_admin", "admin", "super_admin"];
  const valid = new Set<AccountRole>(validRoles);
  const normalized: AccountRole[] = [];
  for (const role of roles) {
    if (!valid.has(role)) {
      throw new AdminCommandError("ROLE_INVALID", "Requested role is invalid.");
    }
    if (!normalized.includes(role)) {
      normalized.push(role);
    }
  }
  return normalized.length > 0 ? normalized : ["user"];
}

function assertRoleGrantAllowed(actor: SessionRbacContext, roles: readonly AccountRole[]): void {
  if (roles.includes("super_admin") && !actor.roles.includes("super_admin")) {
    throw new AdminCommandError("SUPER_ADMIN_ONLY", "Only a super admin can grant super_admin.");
  }
}

function normalizeDistrictMutationRequest(mutation: "create" | "update" | "disable", request: AdminDistrictMutationRequest): AdminDistrictMutationRequest {
  if (mutation !== "disable") {
    return request;
  }
  if (request.state !== "disabled") {
    throw new AdminCommandError("GEO_DISABLE_STATE_REQUIRED", "Disable geo mutation requires disabled state.");
  }
  return { ...request, state: "disabled" };
}

function normalizeSpotMutationRequest(mutation: "create" | "update" | "disable", request: AdminSpotMutationRequest): AdminSpotMutationRequest {
  if (mutation !== "disable") {
    return request;
  }
  if (request.state !== "disabled") {
    throw new AdminCommandError("GEO_DISABLE_STATE_REQUIRED", "Disable geo mutation requires disabled state.");
  }
  return { ...request, state: "disabled" };
}

function requireSessionActor(actor: SessionRbacContext | null): SessionRbacContext {
  if (!actor?.accountId) {
    throw new AdminCommandError("AUTH_REQUIRED", "Authenticated session is required.");
  }
  return actor;
}

function parseOptionalDate(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new AdminCommandError("GEO_DATE_INVALID", "Geo timestamp is invalid.");
  }
  return date;
}

function idempotencyResponse(idempotency: AdminResultBase["idempotency"]): IdempotencyResponse {
  return { operation_id: idempotency.operationId, replayed: idempotency.replayed };
}

function nextRevision(currentRevision: bigint | undefined): string {
  return ((currentRevision ?? 0n) + 1n).toString();
}

function stableHash(value: unknown): string {
  return JSON.stringify(value);
}

function markReplayed<TResult extends AdminResultBase>(result: TResult): TResult {
  return {
    ...result,
    response: {
      ...result.response,
      idempotency: { operation_id: result.idempotency.operationId, replayed: true }
    },
    idempotency: { ...result.idempotency, replayed: true }
  } as TResult;
}
