import {
  createSessionClearCookie,
  createSessionSetCookie,
  extractSessionIdFromCookieHeader,
  TelegramInitDataValidationError,
  validateTelegramInitData,
  verifyAuthSession,
  type AuthSession,
  type AuthSessionStore,
  type ValidTelegramInitData
} from "../../../platform/auth/index.js";

export const telegramAuthRoute = {
  method: "POST",
  path: "/api/v1/auth/telegram",
  auth: "no-session",
  operationId: false
} as const;

export const telegramLogoutRoute = {
  method: "POST",
  path: "/api/v1/auth/logout",
  auth: "account",
  operationId: false
} as const;

export interface TelegramAuthRequestBody {
  readonly init_data?: string;
  readonly initData?: string;
}

export interface TelegramAccountSessionTarget {
  readonly accountId: string;
  readonly characterId: string | null;
}

export interface TelegramAuthDependencies {
  readonly botToken: string;
  readonly sessions: AuthSessionStore;
  readonly resolveAccount: (telegram: ValidTelegramInitData) => TelegramAccountSessionTarget | Promise<TelegramAccountSessionTarget>;
  readonly now?: Date;
  readonly sessionId?: string;
}

export interface TelegramAuthHttpRequest {
  readonly body: TelegramAuthRequestBody;
  readonly dependencies: TelegramAuthDependencies;
  readonly traceId?: string;
}

export interface AuthSessionResponse {
  readonly account_id: string;
  readonly character_id: string | null;
  readonly session: "cookie";
  readonly expires_at: string;
}

export interface ErrorEnvelope {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details: Record<string, never>;
  };
  readonly trace_id: string;
}

export type TelegramAuthHandlerResult =
  | { readonly status: 200; readonly headers: { readonly "set-cookie": string }; readonly body: AuthSessionResponse }
  | { readonly status: 400 | 401; readonly body: ErrorEnvelope };

export async function handleTelegramAuthRequest(request: TelegramAuthHttpRequest): Promise<TelegramAuthHandlerResult> {
  try {
    const initData = request.body.init_data ?? request.body.initData ?? "";
    const now = request.dependencies.now ?? new Date();
    const telegram = await validateTelegramInitData({ initData, botToken: request.dependencies.botToken, now });
    const account = await request.dependencies.resolveAccount(telegram);
    const session = request.dependencies.sessions.create(
      { accountId: account.accountId, telegramUserId: telegram.telegramUserId },
      { now, sessionId: request.dependencies.sessionId }
    );
    return {
      status: 200,
      headers: { "set-cookie": createSessionSetCookie(session.sessionId) },
      body: {
        account_id: account.accountId,
        character_id: account.characterId,
        session: "cookie",
        expires_at: session.expiresAt.toISOString()
      }
    };
  } catch (error) {
    if (error instanceof TelegramInitDataValidationError) {
      return errorResult(401, error.code, "Telegram authentication failed.", request.traceId);
    }
    return errorResult(400, "AUTH_REQUEST_INVALID", "Authentication request is invalid.", request.traceId);
  }
}

export interface SessionExtractionRequest {
  readonly headers: Record<string, string | readonly string[] | undefined>;
  readonly sessions: AuthSessionStore;
  readonly now?: Date;
}

export function extractAuthSessionFromRequest(request: SessionExtractionRequest): AuthSession | null {
  return verifyAuthSession(request.sessions, extractSessionIdFromCookieHeader(getHeader(request.headers, "cookie")), request.now ?? new Date());
}

export interface LogoutRequest {
  readonly headers: Record<string, string | readonly string[] | undefined>;
  readonly sessions: AuthSessionStore;
  readonly now?: Date;
}

export function handleLogoutRequest(request: LogoutRequest): { readonly status: 204; readonly headers: { readonly "set-cookie": string }; readonly body: null } {
  const sessionId = extractSessionIdFromCookieHeader(getHeader(request.headers, "cookie"));
  if (sessionId) {
    request.sessions.revoke(sessionId, request.now ?? new Date());
  }
  return { status: 204, headers: { "set-cookie": createSessionClearCookie() }, body: null };
}

function getHeader(headers: Record<string, string | readonly string[] | undefined>, name: string): string | readonly string[] | undefined {
  return Object.entries(headers).find(([headerName]) => headerName.toLowerCase() === name)?.[1];
}

function errorResult(status: 400 | 401, code: string, message: string, traceId = "auth-telegram"): TelegramAuthHandlerResult {
  return {
    status,
    body: {
      error: {
        code,
        message,
        details: {}
      },
      trace_id: traceId
    }
  };
}
