export interface TelegramInitDataUser {
  readonly id: number;
  readonly username?: string;
  readonly first_name?: string;
  readonly last_name?: string;
}

export interface ValidTelegramInitData {
  readonly telegramUserId: string;
  readonly username: string | null;
  readonly authDate: Date;
  readonly user: TelegramInitDataUser;
}

export interface TelegramInitDataValidationInput {
  readonly initData: string;
  readonly botToken: string;
  readonly now: Date;
  readonly maxAgeSeconds?: number;
}

export class TelegramInitDataValidationError extends Error {
  constructor(readonly code: "TELEGRAM_AUTH_INVALID") {
    super("Telegram auth data is invalid.");
    this.name = "TelegramInitDataValidationError";
  }
}

const defaultMaxAgeSeconds = 24 * 60 * 60;

export async function validateTelegramInitData(input: TelegramInitDataValidationInput): Promise<ValidTelegramInitData> {
  if (!input.botToken || !input.initData.trim()) {
    throw invalidTelegramAuth();
  }

  const params = new URLSearchParams(input.initData);
  const hash = params.get("hash");
  const authDateRaw = params.get("auth_date");
  const userRaw = params.get("user");
  if (!hash || !authDateRaw || !userRaw) {
    throw invalidTelegramAuth();
  }

  const authDateSeconds = Number(authDateRaw);
  if (!Number.isSafeInteger(authDateSeconds) || authDateSeconds <= 0) {
    throw invalidTelegramAuth();
  }

  const ageSeconds = Math.floor(input.now.getTime() / 1000) - authDateSeconds;
  if (ageSeconds < 0 || ageSeconds > (input.maxAgeSeconds ?? defaultMaxAgeSeconds)) {
    throw invalidTelegramAuth();
  }

  const dataCheckString = createDataCheckString(params);
  const secretKey = await hmacSha256Utf8("WebAppData", input.botToken);
  const expectedHash = bytesToHex(await hmacSha256Bytes(secretKey, dataCheckString));
  if (!timingSafeEqualHex(hash, expectedHash)) {
    throw invalidTelegramAuth();
  }

  const user = parseTelegramUser(userRaw);
  return {
    telegramUserId: String(user.id),
    username: user.username ?? null,
    authDate: new Date(authDateSeconds * 1000),
    user
  };
}

function createDataCheckString(params: URLSearchParams): string {
  return [...params.entries()]
    .filter(([key]) => key !== "hash")
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
}

function parseTelegramUser(value: string): TelegramInitDataUser {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!isPlainObject(parsed) || typeof parsed.id !== "number" || !Number.isSafeInteger(parsed.id) || parsed.id <= 0) {
      throw invalidTelegramAuth();
    }
    return {
      id: parsed.id,
      username: typeof parsed.username === "string" && parsed.username.length > 0 ? parsed.username : undefined,
      first_name: typeof parsed.first_name === "string" ? parsed.first_name : undefined,
      last_name: typeof parsed.last_name === "string" ? parsed.last_name : undefined
    };
  } catch (error) {
    if (error instanceof TelegramInitDataValidationError) {
      throw error;
    }
    throw invalidTelegramAuth();
  }
}

async function hmacSha256Utf8(secret: string, value: string): Promise<Uint8Array> {
  const key = await globalThis.crypto.subtle.importKey("raw", toArrayBuffer(utf8(secret)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await globalThis.crypto.subtle.sign("HMAC", key, toArrayBuffer(utf8(value))));
}

async function hmacSha256Bytes(secret: Uint8Array, value: string): Promise<Uint8Array> {
  const key = await globalThis.crypto.subtle.importKey("raw", toArrayBuffer(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await globalThis.crypto.subtle.sign("HMAC", key, toArrayBuffer(utf8(value))));
}

function utf8(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function bytesToHex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function timingSafeEqualHex(left: string, right: string): boolean {
  const normalizedLeft = left.toLowerCase();
  const normalizedRight = right.toLowerCase();
  const maxLength = Math.max(normalizedLeft.length, normalizedRight.length);
  let diff = normalizedLeft.length ^ normalizedRight.length;
  for (let index = 0; index < maxLength; index += 1) {
    diff |= (normalizedLeft.charCodeAt(index) || 0) ^ (normalizedRight.charCodeAt(index) || 0);
  }
  return diff === 0;
}

function invalidTelegramAuth(): TelegramInitDataValidationError {
  return new TelegramInitDataValidationError("TELEGRAM_AUTH_INVALID");
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
