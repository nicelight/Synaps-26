export const sessionCookieName = "synaps_session";

export interface SessionCookieOptions {
  readonly name?: string;
  readonly path?: string;
  readonly maxAgeSeconds?: number;
}

const defaultMaxAgeSeconds = 24 * 60 * 60;

export function createSessionSetCookie(sessionId: string, options: SessionCookieOptions = {}): string {
  return serializeCookie(options.name ?? sessionCookieName, sessionId, {
    path: options.path ?? "/api/v1",
    maxAgeSeconds: options.maxAgeSeconds ?? defaultMaxAgeSeconds,
    httpOnly: true,
    secure: true,
    sameSite: "None"
  });
}

export function createSessionClearCookie(options: SessionCookieOptions = {}): string {
  return serializeCookie(options.name ?? sessionCookieName, "", {
    path: options.path ?? "/api/v1",
    maxAgeSeconds: 0,
    httpOnly: true,
    secure: true,
    sameSite: "None"
  });
}

export function extractSessionIdFromCookieHeader(cookieHeader: string | readonly string[] | undefined, name = sessionCookieName): string | null {
  if (!cookieHeader) {
    return null;
  }
  const header = typeof cookieHeader === "string" ? cookieHeader : cookieHeader.join("; ");
  for (const part of header.split(";")) {
    const [rawKey, ...rawValue] = part.trim().split("=");
    if (rawKey === name) {
      const value = rawValue.join("=");
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

function serializeCookie(
  name: string,
  value: string,
  options: {
    readonly path: string;
    readonly maxAgeSeconds: number;
    readonly httpOnly: boolean;
    readonly secure: boolean;
    readonly sameSite: "None";
  }
): string {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Max-Age=${options.maxAgeSeconds}`, `Path=${options.path}`, `SameSite=${options.sameSite}`];
  if (options.httpOnly) {
    parts.push("HttpOnly");
  }
  if (options.secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}
