import type { TelegramWebhookConfig } from "../../../platform/config/telegram.js";

export const telegramWebhookRoute = {
  method: "POST",
  path: "/api/v1/telegram/webhook",
  auth: "telegram-secret",
  operationId: false
} as const;

export interface TelegramWebhookRequest {
  readonly headers: Record<string, string | readonly string[] | undefined>;
  readonly body: unknown;
  readonly config: TelegramWebhookConfig;
  readonly traceId?: string;
  readonly deduplicator?: TelegramUpdateDeduplicator;
  readonly dispatcher?: TelegramUpdateDispatcher;
}

export interface TelegramWebhookResponse {
  readonly ok: true;
  readonly accepted_update_id: number;
}

export interface TelegramWebhookUpdate {
  readonly update_id: number;
  readonly payload: Record<string, unknown>;
}

export interface TelegramUpdateDeduplicator {
  markDispatchable(updateId: number): boolean;
}

export interface TelegramUpdateDedupSqlExecutor {
  readonly query: (sql: string, params: readonly unknown[]) => Promise<unknown>;
}

export interface DurableTelegramUpdateDeduplicator {
  markDispatchable(updateId: number): Promise<boolean>;
}

export type TelegramUpdateDispatcher = (update: TelegramWebhookUpdate) => void;

export interface ErrorEnvelope {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details: Record<string, never>;
  };
  readonly trace_id: string;
}

export type TelegramWebhookHandlerResult =
  | { readonly status: 200; readonly body: TelegramWebhookResponse }
  | { readonly status: 400 | 401 | 500; readonly body: ErrorEnvelope };

const secretHeaderName = "x-telegram-bot-api-secret-token";
const defaultTelegramUpdateDeduplicator = createInMemoryTelegramUpdateDeduplicator();

export function handleTelegramWebhookRequest(request: TelegramWebhookRequest): TelegramWebhookHandlerResult {
  if (!isValidWebhookSecret(request.headers, request.config.webhookSecret)) {
    return errorResult(401, "TELEGRAM_WEBHOOK_UNAUTHORIZED", "Unauthorized", request.traceId);
  }

  const parsed = parseTelegramWebhookUpdate(request.body);
  if (!parsed.ok) {
    return errorResult(400, "TELEGRAM_WEBHOOK_INVALID", "Invalid webhook payload", request.traceId);
  }

  const deduplicator = request.deduplicator ?? defaultTelegramUpdateDeduplicator;
  const shouldDispatch = deduplicator.markDispatchable(parsed.update.update_id);
  if (shouldDispatch) {
    const dispatch = request.dispatcher ?? noopTelegramUpdateDispatcher;
    dispatch(parsed.update);
  }

  return {
    status: 200,
    body: {
      ok: true,
      accepted_update_id: parsed.update.update_id
    }
  };
}

export function parseTelegramWebhookUpdate(body: unknown): { readonly ok: true; readonly update: TelegramWebhookUpdate } | { readonly ok: false } {
  if (!isPlainObject(body)) {
    return { ok: false };
  }

  if (!Object.hasOwn(body, "update_id")) {
    return { ok: false };
  }

  const updateId = body.update_id;
  if (typeof updateId !== "number" || !Number.isSafeInteger(updateId) || updateId < 0) {
    return { ok: false };
  }

  return { ok: true, update: { update_id: updateId, payload: body } };
}

export function createInMemoryTelegramUpdateDeduplicator(): TelegramUpdateDeduplicator {
  let highestProcessedUpdateId: number | null = null;

  return {
    markDispatchable(updateId: number): boolean {
      if (highestProcessedUpdateId !== null && updateId <= highestProcessedUpdateId) {
        return false;
      }

      highestProcessedUpdateId = updateId;
      return true;
    }
  };
}

export class PostgresTelegramUpdateDeduplicator implements DurableTelegramUpdateDeduplicator {
  constructor(private readonly executor: TelegramUpdateDedupSqlExecutor) {}

  async markDispatchable(updateId: number): Promise<boolean> {
    const rows = await this.executor.query(
      `INSERT INTO telegram_update_dedup (id, highest_processed_update_id, updated_at)
       VALUES (true, $1, now())
       ON CONFLICT (id) DO UPDATE
       SET highest_processed_update_id = EXCLUDED.highest_processed_update_id,
           updated_at = EXCLUDED.updated_at
       WHERE telegram_update_dedup.highest_processed_update_id < EXCLUDED.highest_processed_update_id
       RETURNING highest_processed_update_id`,
      [updateId]
    );
    return Array.isArray(rows) && rows.length > 0;
  }
}

export function createPostgresTelegramUpdateDeduplicator(executor: TelegramUpdateDedupSqlExecutor): DurableTelegramUpdateDeduplicator {
  return new PostgresTelegramUpdateDeduplicator(executor);
}

export function isValidWebhookSecret(headers: TelegramWebhookRequest["headers"], expectedSecret: string | null): boolean {
  if (!expectedSecret) {
    return false;
  }

  const providedSecret = getHeader(headers, secretHeaderName);
  if (!providedSecret) {
    return false;
  }

  return timingSafeHashEqual(providedSecret, expectedSecret);
}

function getHeader(headers: TelegramWebhookRequest["headers"], name: string): string | null {
  const directValue = Object.entries(headers).find(([headerName]) => headerName.toLowerCase() === name)?.[1];
  const value = Array.isArray(directValue) ? directValue[0] : directValue;
  return typeof value === "string" && value.length > 0 ? value : null;
}

function timingSafeHashEqual(left: string, right: string): boolean {
  const maxLength = Math.max(left.length, right.length);
  let diff = left.length ^ right.length;

  for (let index = 0; index < maxLength; index += 1) {
    diff |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }

  return diff === 0;
}

function errorResult(status: 400 | 401 | 500, code: string, message: string, traceId = "telegram-webhook"): TelegramWebhookHandlerResult {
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

function noopTelegramUpdateDispatcher(_update: TelegramWebhookUpdate): void {
  // TASK-FT015-002 establishes the safe dispatch boundary; outbound Telegram API wiring stays out of scope.
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}
