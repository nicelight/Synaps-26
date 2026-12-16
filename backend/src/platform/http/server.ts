import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import process from "node:process";

import { createInMemoryAuthSessionStore, extractSessionIdFromCookieHeader, type AuthSession, type AuthSessionStore } from "../auth/index.js";
import { createInMemoryAuditEventStore } from "../audit/index.js";
import { parseTelegramWebhookConfig } from "../config/telegram.js";
import type { SessionRbacContext } from "../rbac/index.js";
import {
  extractAuthSessionFromRequest,
  handleLogoutRequest,
  handleTelegramAuthRequest
} from "../../slices/account-and-character-onboarding/index.js";
import {
  createInMemoryAdminGeoLocationsRepository,
  handleAdminChatSearchRequest,
  handleAdminGeoLocationsRequest
} from "../../slices/admin-geo-and-roles/index.js";
import {
  createInMemoryDistrictMessageIdempotencyStore,
  handleSendDistrictMessageRequest,
  type SendDistrictMessageRequest
} from "../../slices/district-chat/index.js";
import {
  createInMemoryUserSpotsReadRepository,
  handleUserSpotDetailsRequest,
  handleUserSpotsRequest
} from "../../slices/geo-zones-and-spots/index.js";
import { handleMapCharactersRequest } from "../../slices/map-presence/index.js";
import {
  handleCreateBlockRequest,
  handleCreateReportRequest,
  handleCreateReportContextGrantRequest,
  handleReadReportContextMessagesRequest,
  handleRemoveBlockRequest,
  handleUpdateReportStatusRequest,
  type CreateBlockRequest,
  type CreateReportContextGrantRequest,
  type CreateReportRequest,
  type RemoveBlockRequest,
  type UpdateReportStatusRequest
} from "../../slices/moderation-and-safety/index.js";
import {
  buildStatusTopicsResponse,
  createInMemoryStatusMutationIdempotencyStore,
  handleSetCharacterStatusRequest,
  type SetCharacterStatusRequest
} from "../../slices/status-selection/index.js";
import { handleTelegramWebhookRequest } from "../../slices/telegram-notifications/index.js";

const maxJsonBodyBytes = 1_048_576;

export interface BackendHttpServerOptions {
  readonly env?: Record<string, string | undefined>;
  readonly sessions?: AuthSessionStore;
}

interface HttpRequestContext {
  readonly method: string;
  readonly path: string;
  readonly query: Record<string, string | readonly string[]>;
  readonly headers: Record<string, string | readonly string[] | undefined>;
  readonly body: unknown;
  readonly traceId: string;
  readonly env: Record<string, string | undefined>;
  readonly sessions: AuthSessionStore;
}

type HttpResult = {
  readonly status: number;
  readonly headers?: Record<string, string>;
  readonly body: unknown;
};

const defaultSessions = createInMemoryAuthSessionStore();
const statusIdempotency = createInMemoryStatusMutationIdempotencyStore();
const districtMessageIdempotency = createInMemoryDistrictMessageIdempotencyStore();
const auditStore = createInMemoryAuditEventStore();
const emptyMapCharactersRepository = { findViewportCharacterCandidates: () => [] };
const emptyUserSpotsRepository = createInMemoryUserSpotsReadRepository([]);
const emptyAdminGeoRepository = createInMemoryAdminGeoLocationsRepository({ cities: [] });
const emptyAdminChatSearchRepository = { listMessages: () => [] };

export function createBackendHttpServer(options: BackendHttpServerOptions = {}): Server {
  const env = options.env ?? process.env;
  const sessions = options.sessions ?? defaultSessions;

  return createServer((request, response) => {
    void handleNodeRequest(request, response, env, sessions);
  });
}

export function startBackendHttpServer(options: BackendHttpServerOptions & { readonly port?: number } = {}): Server {
  const env = options.env ?? process.env;
  const port = options.port ?? parsePort(env.PORT);
  const server = createBackendHttpServer({ env, sessions: options.sessions });
  server.listen(port, () => {
    console.log(`backend http server listening on ${port}`);
  });
  return server;
}

export async function dispatchBackendHttpRequest(context: HttpRequestContext): Promise<HttpResult> {
  const originGuardResult = guardCookieAuthMutationOrigin(context);
  if (originGuardResult) {
    return originGuardResult;
  }

  if (context.method === "GET" && context.path === "/health") {
    return json(200, { ok: true, service: "backend" });
  }

  if (context.method === "GET" && context.path === "/ready") {
    return json(200, { ok: true, service: "backend", checks: { http: "ok" } });
  }

  if (context.method === "GET" && context.path === "/api/v1/status-topics") {
    return json(200, buildStatusTopicsResponse());
  }

  if (context.method === "POST" && context.path === "/api/v1/auth/telegram") {
    const botToken = context.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!botToken) {
      return json(503, errorEnvelope("TELEGRAM_AUTH_NOT_CONFIGURED", "Telegram authentication is not configured.", context.traceId));
    }
    return fromHandlerResult(await handleTelegramAuthRequest({
      body: requestBody(context.body),
      dependencies: {
        botToken,
        sessions: context.sessions,
        resolveAccount: (telegram) => ({
          accountId: `telegram:${telegram.telegramUserId}`,
          characterId: `character:${telegram.telegramUserId}`
        })
      },
      traceId: context.traceId
    }));
  }

  if (context.method === "POST" && context.path === "/api/v1/auth/logout") {
    return fromHandlerResult(handleLogoutRequest({ headers: context.headers, sessions: context.sessions }));
  }

  if (context.method === "POST" && context.path === "/api/v1/telegram/webhook") {
    return fromHandlerResult(handleTelegramWebhookRequest({
      headers: context.headers,
      body: context.body,
      config: parseTelegramWebhookConfig(context.env),
      traceId: context.traceId
    }));
  }

  if (context.method === "POST" && context.path === "/api/v1/characters/me/status") {
    return fromHandlerResult(handleSetCharacterStatusRequest({
      actor: characterActor(context),
      body: requestBody<SetCharacterStatusRequest>(context.body),
      traceId: context.traceId,
      idempotencyStore: statusIdempotency
    }));
  }

  if (context.method === "GET" && context.path === "/api/v1/map/characters") {
    const actor = characterActor(context);
    return fromHandlerResult(await handleMapCharactersRequest({
      viewer: actor ? { viewerCharacterId: actor.characterId } : null,
      query: context.query,
      repository: emptyMapCharactersRepository,
      traceId: context.traceId
    }));
  }

  if (context.method === "GET" && context.path === "/api/v1/geo/spots") {
    const actor = characterActor(context);
    return fromHandlerResult(await handleUserSpotsRequest({
      viewer: actor ? { viewerCharacterId: actor.characterId } : null,
      query: context.query,
      repository: emptyUserSpotsRepository,
      traceId: context.traceId
    }));
  }

  const spotMatch = matchPath(context.path, "/api/v1/geo/spots/{spot_id}");
  if (context.method === "GET" && spotMatch) {
    const actor = characterActor(context);
    return fromHandlerResult(await handleUserSpotDetailsRequest({
      viewer: actor ? { viewerCharacterId: actor.characterId } : null,
      params: spotMatch,
      repository: emptyUserSpotsRepository,
      traceId: context.traceId
    }));
  }

  if (context.method === "GET" && context.path === "/api/v1/admin/geo/locations") {
    return fromHandlerResult(await handleAdminGeoLocationsRequest({
      actor: rbacActor(context),
      query: singleValueQuery(context.query),
      repository: emptyAdminGeoRepository,
      traceId: context.traceId
    }));
  }

  if (context.method === "GET" && context.path === "/api/v1/admin/chat-search") {
    return fromHandlerResult(await handleAdminChatSearchRequest({
      actor: rbacActor(context),
      query: singleValueQuery(context.query),
      repository: emptyAdminChatSearchRepository,
      auditStore,
      traceId: context.traceId
    }));
  }

  if (context.method === "POST" && context.path === "/api/v1/reports") {
    return fromHandlerResult(await handleCreateReportRequest({ actor: characterActor(context), body: requestBody<CreateReportRequest>(context.body), traceId: context.traceId }));
  }

  if (context.method === "POST" && context.path === "/api/v1/blocks") {
    return fromHandlerResult(await handleCreateBlockRequest({ actor: characterActor(context), body: requestBody<CreateBlockRequest>(context.body), traceId: context.traceId }));
  }

  const unblockMatch = matchPath(context.path, "/api/v1/blocks/{blocked_character_id}");
  if (context.method === "DELETE" && unblockMatch) {
    return fromHandlerResult(await handleRemoveBlockRequest({ actor: characterActor(context), params: unblockMatch, body: requestBody<RemoveBlockRequest>(context.body), traceId: context.traceId }));
  }

  const reportMatch = matchPath(context.path, "/api/v1/admin/reports/{report_id}");
  if (context.method === "PATCH" && reportMatch) {
    return fromHandlerResult(await handleUpdateReportStatusRequest({ actor: rbacActor(context), params: reportMatch, body: requestBody<UpdateReportStatusRequest>(context.body), findReport: () => null, traceId: context.traceId }));
  }

  const grantMatch = matchPath(context.path, "/api/v1/admin/reports/{report_id}/context-grants");
  if (context.method === "POST" && grantMatch) {
    return fromHandlerResult(await handleCreateReportContextGrantRequest({ actor: rbacActor(context), params: grantMatch, body: requestBody<CreateReportContextGrantRequest>(context.body), findReport: () => null, traceId: context.traceId }));
  }

  const contextMessagesMatch = matchPath(context.path, "/api/v1/admin/reports/{report_id}/context-chats/{grant_id}/messages");
  if (context.method === "GET" && contextMessagesMatch) {
    return fromHandlerResult(await handleReadReportContextMessagesRequest({
      actor: rbacActor(context),
      params: contextMessagesMatch,
      query: singleValueQuery(context.query) as never,
      findReport: () => null,
      findGrant: () => null,
      auditStore,
      adapters: [],
      traceId: context.traceId
    }));
  }

  const districtMessageMatch = matchPath(context.path, "/api/v1/districts/{district_id}/chat/messages");
  if (context.method === "POST" && districtMessageMatch) {
    return fromHandlerResult(await handleSendDistrictMessageRequest({
      actor: characterActor(context),
      params: districtMessageMatch,
      body: requestBody<SendDistrictMessageRequest>(context.body),
      findDistrictChat: () => null,
      traceId: context.traceId,
      idempotencyStore: districtMessageIdempotency
    }));
  }

  return json(404, errorEnvelope("NOT_FOUND", "Endpoint not found.", context.traceId));
}

async function handleNodeRequest(request: IncomingMessage, response: ServerResponse, env: Record<string, string | undefined>, sessions: AuthSessionStore): Promise<void> {
  const traceId = headerValue(request.headers["x-trace-id"]) ?? globalThis.crypto.randomUUID();
  try {
    const url = new URL(request.url ?? "/", "http://localhost");
    const body = await readJsonBody(request);
    const result = await dispatchBackendHttpRequest({
      method: (request.method ?? "GET").toUpperCase(),
      path: url.pathname,
      query: queryFromUrl(url),
      headers: request.headers,
      body,
      traceId,
      env,
      sessions
    });
    writeResult(response, result);
  } catch (error) {
    const result = error instanceof HttpRequestError
      ? json(error.status, errorEnvelope(error.code, error.message, traceId))
      : json(500, errorEnvelope("INTERNAL_ERROR", "Internal server error.", traceId));
    writeResult(response, result);
  }
}

function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const method = (request.method ?? "GET").toUpperCase();
  if (method === "GET" || method === "HEAD") {
    return Promise.resolve(null);
  }

  return new Promise((resolve, reject) => {
    let raw = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > maxJsonBodyBytes) {
        reject(new HttpRequestError(413, "REQUEST_BODY_TOO_LARGE", "Request body is too large."));
      }
    });
    request.on("end", () => {
      if (raw.trim() === "") {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new HttpRequestError(400, "JSON_INVALID", "Request body must be valid JSON."));
      }
    });
    request.on("error", reject);
  });
}

function writeResult(response: ServerResponse, result: HttpResult): void {
  response.statusCode = result.status;
  response.setHeader("content-type", "application/json; charset=utf-8");
  for (const [name, value] of Object.entries(result.headers ?? {})) {
    response.setHeader(name, value);
  }
  if (result.status === 204 || result.body === null) {
    response.end();
    return;
  }
  response.end(JSON.stringify(result.body, (_key, value: unknown) => typeof value === "bigint" ? value.toString() : value));
}

function fromHandlerResult(result: { readonly status: number; readonly headers?: Record<string, string>; readonly body: unknown }): HttpResult {
  return json(result.status, result.body, result.headers);
}

function json(status: number, body: unknown, headers?: Record<string, string>): HttpResult {
  return { status, headers, body };
}

function errorEnvelope(code: string, message: string, traceId: string): { readonly error: { readonly code: string; readonly message: string; readonly details: Record<string, never> }; readonly trace_id: string } {
  return { error: { code, message, details: {} }, trace_id: traceId };
}

function guardCookieAuthMutationOrigin(context: HttpRequestContext): HttpResult | null {
  if (!isStateChangingMethod(context.method) || context.path === "/api/v1/telegram/webhook") {
    return null;
  }

  if (!extractSessionIdFromCookieHeader(context.headers.cookie)) {
    return null;
  }

  const allowedOrigins = parseAllowedOrigins(context.env);
  const requestOrigin = requestOriginFromHeaders(context.headers);
  if (!requestOrigin || !allowedOrigins.has(requestOrigin)) {
    return json(403, errorEnvelope("CSRF_ORIGIN_FORBIDDEN", "Request origin is not allowed.", context.traceId));
  }

  return null;
}

function isStateChangingMethod(method: string): boolean {
  return method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";
}

function parseAllowedOrigins(env: Record<string, string | undefined>): Set<string> {
  return new Set([
    ...splitOrigins(env.CSRF_ALLOWED_ORIGINS),
    ...splitOrigins(env.CORS_ALLOWED_ORIGINS),
    ...splitOrigins(env.PUBLIC_APP_ORIGIN),
    ...splitOrigins(env.PUBLIC_ADMIN_ORIGIN)
  ]);
}

function splitOrigins(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

function requestOriginFromHeaders(headers: HttpRequestContext["headers"]): string | null {
  const origin = headerValue(headers.origin);
  if (origin) {
    return origin === "null" ? null : origin;
  }

  const referer = headerValue(headers.referer);
  if (!referer) {
    return null;
  }

  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

function characterActor(context: HttpRequestContext): { readonly characterId: string; readonly accountId: string } | null {
  const session = sessionFromContext(context);
  return session ? { accountId: session.accountId, characterId: session.telegramUserId.startsWith("character:") ? session.telegramUserId : `character:${session.telegramUserId}` } : null;
}

function rbacActor(context: HttpRequestContext): SessionRbacContext | null {
  const session = sessionFromContext(context);
  return session ? { accountId: session.accountId, characterId: characterActor(context)?.characterId ?? null, roles: ["user"] } : null;
}

function sessionFromContext(context: HttpRequestContext): AuthSession | null {
  return extractAuthSessionFromRequest({ headers: context.headers, sessions: context.sessions });
}

function queryFromUrl(url: URL): Record<string, string | readonly string[]> {
  const query: Record<string, string | string[]> = {};
  for (const [key, value] of url.searchParams.entries()) {
    const existing = query[key];
    if (Array.isArray(existing)) {
      existing.push(value);
    } else if (existing === undefined) {
      query[key] = value;
    } else {
      query[key] = [existing, value];
    }
  }
  return query;
}

function singleValueQuery(query: Record<string, string | readonly string[]>): Record<string, string | undefined> {
  const result: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(query)) {
    result[key] = Array.isArray(value) ? value[0] : value;
  }
  return result;
}

function requestBody<T>(value: unknown): T {
  return (typeof value === "object" && value !== null && !Array.isArray(value) ? value : {}) as T;
}

function matchPath(path: string, pattern: string): Record<string, string> | null {
  const pathParts = path.split("/").filter(Boolean);
  const patternParts = pattern.split("/").filter(Boolean);
  if (pathParts.length !== patternParts.length) {
    return null;
  }
  const params: Record<string, string> = {};
  for (let index = 0; index < patternParts.length; index += 1) {
    const patternPart = patternParts[index];
    const pathPart = pathParts[index];
    if (patternPart.startsWith("{") && patternPart.endsWith("}")) {
      params[patternPart.slice(1, -1)] = decodeURIComponent(pathPart);
    } else if (patternPart !== pathPart) {
      return null;
    }
  }
  return params;
}

function headerValue(value: string | readonly string[] | undefined): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" && first.length > 0 ? first : null;
}

function parsePort(value: string | undefined): number {
  const port = Number(value ?? "3000");
  return Number.isInteger(port) && port > 0 && port <= 65_535 ? port : 3000;
}

class HttpRequestError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.name = "HttpRequestError";
  }
}
