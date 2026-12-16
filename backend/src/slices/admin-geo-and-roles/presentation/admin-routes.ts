import { GeoZoneDomainError } from "../../geo-zones-and-spots/index.js";
import { commitAuditDrafts, type AuditEventStore } from "../../../platform/audit/index.js";
import { RbacError, type SessionRbacContext } from "../../../platform/rbac/index.js";
import {
  adminMutateCityCommand,
  adminSetCharacterEnlightenedCommand,
  adminUpdateCharacterGenderCommand,
  adminMutateDistrictCommand,
  adminMutateSpotCommand,
  updateAccountRolesCommand,
  AdminCommandError,
  type AdminCityMutationRequest,
  type AdminSetCharacterEnlightenedRequest,
  type AdminDistrictMutationRequest,
  type AdminIdempotencyStore,
  type AdminSpotMutationRequest,
  type AdminUpdateCharacterGenderRequest,
  type UpdateAccountRolesRequest
} from "../application/admin-commands.js";
import {
  queryAdminGeoLocations,
  AdminGeoLocationsError,
  type AdminGeoLocationsRepository
} from "../application/admin-geo-locations.js";
import {
  prepareAdminChatSearchAccess,
  readPreparedAdminChatSearchMessages,
  AdminChatSearchError,
  type AdminChatSearchAuditEventDraft,
  type AdminChatSearchConversationType,
  type AdminChatSearchRepository,
  type AdminChatSearchResponse
} from "../application/admin-chat-search.js";

export const adminGeoAndRolesRoutes = {
  updateAccountRoles: { method: "PATCH", path: "/api/v1/admin/accounts/{account_id}/roles", auth: "admin", operationId: true },
  updateCharacterGender: { method: "PATCH", path: "/api/v1/admin/characters/{character_id}/gender", auth: "admin", operationId: true },
  setCharacterEnlightened: { method: "PATCH", path: "/api/v1/admin/characters/{character_id}/enlightened", auth: "admin", operationId: true },
  createCity: { method: "POST", path: "/api/v1/admin/geo/cities", auth: "admin", operationId: true },
  updateCity: { method: "PATCH", path: "/api/v1/admin/geo/cities/{city_id}", auth: "admin", operationId: true },
  disableCity: { method: "POST", path: "/api/v1/admin/geo/cities/{city_id}/disable", auth: "admin", operationId: true },
  createDistrict: { method: "POST", path: "/api/v1/admin/geo/districts", auth: "admin", operationId: true },
  updateDistrict: { method: "PATCH", path: "/api/v1/admin/geo/districts/{district_id}", auth: "admin", operationId: true },
  disableDistrict: { method: "POST", path: "/api/v1/admin/geo/districts/{district_id}/disable", auth: "admin", operationId: true },
  createSpot: { method: "POST", path: "/api/v1/admin/geo/spots", auth: "admin", operationId: true },
  updateSpot: { method: "PATCH", path: "/api/v1/admin/geo/spots/{spot_id}", auth: "admin", operationId: true },
  disableSpot: { method: "POST", path: "/api/v1/admin/geo/spots/{spot_id}/disable", auth: "admin", operationId: true },
  listLocations: { method: "GET", path: "/api/v1/admin/geo/locations", auth: "admin/moderator", operationId: false },
  chatSearch: { method: "GET", path: "/api/v1/admin/chat-search", auth: "admin", operationId: false }
} as const;

export interface ErrorEnvelope {
  readonly error: { readonly code: string; readonly message: string; readonly details: Record<string, never> };
  readonly trace_id: string;
}

export type HandlerResult<TBody> = { readonly status: 200 | 201; readonly body: TBody } | { readonly status: 400 | 401 | 403 | 404 | 409; readonly body: ErrorEnvelope };

export async function handleAdminChatSearchRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly query: {
    readonly reason_code?: string | null;
    readonly q?: string | null;
    readonly chat_type?: AdminChatSearchConversationType | readonly AdminChatSearchConversationType[] | null;
    readonly from?: string | null;
    readonly to?: string | null;
  };
  readonly repository: AdminChatSearchRepository;
  readonly auditStore?: AuditEventStore | null;
  readonly commitAuditEvents?: (drafts: readonly AdminChatSearchAuditEventDraft[]) => void | Promise<void>;
  readonly now?: Date;
  readonly traceId?: string;
}): Promise<HandlerResult<AdminChatSearchResponse>> {
  try {
    const traceId = request.traceId ?? "admin-chat-search";
    const now = request.now ?? new Date();
    const prepared = prepareAdminChatSearchAccess({
      actor: request.actor ?? null,
      query: {
        reason_code: request.query.reason_code ?? null,
        q: request.query.q ?? null,
        chat_type: request.query.chat_type ?? null,
        from: request.query.from ? parseQueryDate(request.query.from) : null,
        to: request.query.to ? parseQueryDate(request.query.to) : null
      },
      now,
      traceId
    });
    await commitAuditDrafts({ drafts: prepared.auditEventDrafts, auditStore: request.auditStore, commitAuditEvents: request.commitAuditEvents });
    const response = await readPreparedAdminChatSearchMessages({ prepared, repository: request.repository, now });
    return { status: 200, body: response };
  } catch (error) {
    return adminErrorResult(error, request.traceId ?? "admin-chat-search");
  }
}

export async function handleAdminCityMutationRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly mutation: "create" | "update" | "disable";
  readonly params?: { readonly city_id?: string };
  readonly body: AdminCityMutationRequest;
  readonly now?: Date;
  readonly traceId?: string;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<ReturnType<typeof adminMutateCityCommand>>;
}): Promise<HandlerResult<ReturnType<typeof adminMutateCityCommand>["response"]>> {
  try {
    const body = request.params?.city_id ? { ...request.body, city_id: request.params.city_id } : request.body;
    const result = adminMutateCityCommand({ actor: request.actor ?? null, mutation: request.mutation, request: body, now: request.now ?? new Date(), currentRevision: request.currentRevision, idempotencyStore: request.idempotencyStore });
    return { status: request.mutation === "create" ? 201 : 200, body: result.response };
  } catch (error) {
    return adminErrorResult(error, request.traceId ?? "admin-geo-city");
  }
}

export async function handleAdminGeoLocationsRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly query?: { readonly city_id?: string | null; readonly district_id?: string | null };
  readonly repository: AdminGeoLocationsRepository;
  readonly traceId?: string;
}): Promise<HandlerResult<Awaited<ReturnType<typeof queryAdminGeoLocations>>>> {
  try {
    const result = await queryAdminGeoLocations({ actor: request.actor ?? null, repository: request.repository, filters: request.query });
    return { status: 200, body: result };
  } catch (error) {
    return adminErrorResult(error, request.traceId ?? "admin-geo-locations");
  }
}

export async function handleUpdateAccountRolesRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly params: { readonly account_id?: string };
  readonly body: UpdateAccountRolesRequest;
  readonly now?: Date;
  readonly traceId?: string;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<ReturnType<typeof updateAccountRolesCommand>>;
}): Promise<HandlerResult<ReturnType<typeof updateAccountRolesCommand>["response"]>> {
  const accountId = request.params.account_id ?? "";
  if (!accountId) {
    return { status: 400, body: errorEnvelope("ACCOUNT_ID_REQUIRED", "Account id is required.", request.traceId ?? "admin-roles") };
  }
  try {
    const result = updateAccountRolesCommand({ actor: request.actor ?? null, accountId, request: request.body, now: request.now ?? new Date(), currentRevision: request.currentRevision, idempotencyStore: request.idempotencyStore });
    return { status: 200, body: result.response };
  } catch (error) {
    return adminErrorResult(error, request.traceId ?? "admin-roles");
  }
}

export async function handleAdminDistrictMutationRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly mutation: "create" | "update" | "disable";
  readonly params?: { readonly district_id?: string };
  readonly body: AdminDistrictMutationRequest;
  readonly now?: Date;
  readonly traceId?: string;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<ReturnType<typeof adminMutateDistrictCommand>>;
}): Promise<HandlerResult<ReturnType<typeof adminMutateDistrictCommand>["response"]>> {
  try {
    const body = request.params?.district_id ? { ...request.body, district_id: request.params.district_id } : request.body;
    const result = adminMutateDistrictCommand({ actor: request.actor ?? null, mutation: request.mutation, request: body, now: request.now ?? new Date(), currentRevision: request.currentRevision, idempotencyStore: request.idempotencyStore });
    return { status: request.mutation === "create" ? 201 : 200, body: result.response };
  } catch (error) {
    return adminErrorResult(error, request.traceId ?? "admin-geo-district");
  }
}

export async function handleAdminSpotMutationRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly mutation: "create" | "update" | "disable";
  readonly params?: { readonly spot_id?: string };
  readonly body: AdminSpotMutationRequest;
  readonly now?: Date;
  readonly traceId?: string;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<ReturnType<typeof adminMutateSpotCommand>>;
}): Promise<HandlerResult<ReturnType<typeof adminMutateSpotCommand>["response"]>> {
  try {
    const body = request.params?.spot_id ? { ...request.body, spot_id: request.params.spot_id } : request.body;
    const result = adminMutateSpotCommand({ actor: request.actor ?? null, mutation: request.mutation, request: body, now: request.now ?? new Date(), currentRevision: request.currentRevision, idempotencyStore: request.idempotencyStore });
    return { status: request.mutation === "create" ? 201 : 200, body: result.response };
  } catch (error) {
    return adminErrorResult(error, request.traceId ?? "admin-geo-spot");
  }
}

export async function handleAdminUpdateCharacterGenderRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly params: { readonly character_id?: string };
  readonly body: AdminUpdateCharacterGenderRequest;
  readonly now?: Date;
  readonly traceId?: string;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<ReturnType<typeof adminUpdateCharacterGenderCommand>>;
}): Promise<HandlerResult<ReturnType<typeof adminUpdateCharacterGenderCommand>["response"]>> {
  const characterId = request.params.character_id ?? "";
  if (!characterId) {
    return { status: 400, body: errorEnvelope("CHARACTER_ID_REQUIRED", "Character id is required.", request.traceId ?? "admin-character-gender") };
  }
  try {
    const result = adminUpdateCharacterGenderCommand({ actor: request.actor ?? null, characterId, request: request.body, now: request.now ?? new Date(), currentRevision: request.currentRevision, idempotencyStore: request.idempotencyStore });
    return { status: 200, body: result.response };
  } catch (error) {
    return adminErrorResult(error, request.traceId ?? "admin-character-gender");
  }
}

export async function handleAdminSetCharacterEnlightenedRequest(request: {
  readonly actor?: SessionRbacContext | null;
  readonly params: { readonly character_id?: string };
  readonly body: AdminSetCharacterEnlightenedRequest;
  readonly now?: Date;
  readonly traceId?: string;
  readonly currentRevision?: bigint;
  readonly idempotencyStore?: AdminIdempotencyStore<ReturnType<typeof adminSetCharacterEnlightenedCommand>>;
}): Promise<HandlerResult<ReturnType<typeof adminSetCharacterEnlightenedCommand>["response"]>> {
  const characterId = request.params.character_id ?? "";
  if (!characterId) {
    return { status: 400, body: errorEnvelope("CHARACTER_ID_REQUIRED", "Character id is required.", request.traceId ?? "admin-character-enlightened") };
  }
  try {
    const result = adminSetCharacterEnlightenedCommand({ actor: request.actor ?? null, characterId, request: request.body, now: request.now ?? new Date(), currentRevision: request.currentRevision, idempotencyStore: request.idempotencyStore });
    return { status: 200, body: result.response };
  } catch (error) {
    return adminErrorResult(error, request.traceId ?? "admin-character-enlightened");
  }
}

function adminErrorResult(error: unknown, traceId: string): HandlerResult<never> {
  if (error instanceof AdminCommandError || error instanceof AdminGeoLocationsError || error instanceof AdminChatSearchError || error instanceof GeoZoneDomainError || error instanceof RbacError) {
    return { status: statusForCode(error.code), body: errorEnvelope(error.code, error.message, traceId) };
  }
  return { status: 400, body: errorEnvelope("ADMIN_REQUEST_INVALID", "Admin request is invalid.", traceId) };
}

function statusForCode(code: string): 400 | 401 | 403 | 404 | 409 {
  if (code === "AUTH_REQUIRED") {
    return 401;
  }
  if (code === "ADMIN_ONLY" || code === "SUPER_ADMIN_ONLY") {
    return 403;
  }
  if (code === "IDEMPOTENCY_MISMATCH") {
    return 409;
  }
  return 400;
}

function errorEnvelope(code: string, message: string, traceId: string): ErrorEnvelope {
  return { error: { code, message, details: {} }, trace_id: traceId };
}

function parseQueryDate(value: string): Date {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new AdminChatSearchError("ADMIN_CHAT_SEARCH_TIME_WINDOW_INVALID", "Admin chat search time window is invalid.");
  }
  return date;
}
