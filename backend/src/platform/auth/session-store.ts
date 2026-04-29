export interface AuthSession {
  readonly sessionId: string;
  readonly accountId: string;
  readonly telegramUserId: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  readonly absoluteExpiresAt: Date;
  readonly revokedAt: Date | null;
}

export interface SessionIssuerOptions {
  readonly now: Date;
  readonly sessionId?: string;
  readonly ttlMs?: number;
  readonly absoluteTtlMs?: number;
}

export interface AuthSessionStore {
  create(input: { readonly accountId: string; readonly telegramUserId: string }, options: SessionIssuerOptions): AuthSession;
  get(sessionId: string): AuthSession | null;
  revoke(sessionId: string, now: Date): void;
}

const defaultTtlMs = 24 * 60 * 60 * 1000;
const defaultAbsoluteTtlMs = 30 * 24 * 60 * 60 * 1000;

export function createInMemoryAuthSessionStore(): AuthSessionStore {
  const sessions = new Map<string, AuthSession>();
  return {
    create: (input, options) => {
      const sessionId = options.sessionId ?? createOpaqueSessionId();
      const session: AuthSession = {
        sessionId,
        accountId: input.accountId,
        telegramUserId: input.telegramUserId,
        createdAt: new Date(options.now.getTime()),
        expiresAt: new Date(options.now.getTime() + (options.ttlMs ?? defaultTtlMs)),
        absoluteExpiresAt: new Date(options.now.getTime() + (options.absoluteTtlMs ?? defaultAbsoluteTtlMs)),
        revokedAt: null
      };
      sessions.set(sessionId, session);
      return session;
    },
    get: (sessionId) => sessions.get(sessionId) ?? null,
    revoke: (sessionId, now) => {
      const existing = sessions.get(sessionId);
      if (existing) {
        sessions.set(sessionId, { ...existing, revokedAt: new Date(now.getTime()) });
      }
    }
  };
}

export function verifyAuthSession(store: AuthSessionStore, sessionId: string | null, now: Date): AuthSession | null {
  if (!sessionId) {
    return null;
  }
  const session = store.get(sessionId);
  if (!session || session.revokedAt) {
    return null;
  }
  if (session.expiresAt.getTime() <= now.getTime() || session.absoluteExpiresAt.getTime() <= now.getTime()) {
    return null;
  }
  return session;
}

function createOpaqueSessionId(): string {
  return globalThis.crypto.randomUUID();
}
