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

export interface AuthSessionSqlExecutor {
  readonly query: (sql: string, params: readonly unknown[]) => Promise<unknown>;
}

export interface DurableAuthSessionStore {
  create(input: { readonly accountId: string; readonly telegramUserId: string }, options: SessionIssuerOptions): Promise<AuthSession>;
  get(sessionId: string): Promise<AuthSession | null>;
  revoke(sessionId: string, now: Date): Promise<void>;
}

export class PostgresAuthSessionStore implements DurableAuthSessionStore {
  constructor(private readonly executor: AuthSessionSqlExecutor) {}

  async create(input: { readonly accountId: string; readonly telegramUserId: string }, options: SessionIssuerOptions): Promise<AuthSession> {
    const session = createAuthSession(input, options);
    await this.executor.query(
      `INSERT INTO auth_sessions (session_id, account_id, telegram_user_id, created_at, expires_at, absolute_expires_at, revoked_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        session.sessionId,
        session.accountId,
        session.telegramUserId,
        session.createdAt.toISOString(),
        session.expiresAt.toISOString(),
        session.absoluteExpiresAt.toISOString(),
        session.revokedAt
      ]
    );
    return session;
  }

  async get(sessionId: string): Promise<AuthSession | null> {
    const rows = await this.executor.query(
      `SELECT session_id, account_id, telegram_user_id, created_at, expires_at, absolute_expires_at, revoked_at
       FROM auth_sessions
       WHERE session_id = $1`,
      [sessionId]
    );
    return mapAuthSessionRows(rows)[0] ?? null;
  }

  async revoke(sessionId: string, now: Date): Promise<void> {
    await this.executor.query(
      `UPDATE auth_sessions
       SET revoked_at = COALESCE(revoked_at, $2)
       WHERE session_id = $1`,
      [sessionId, now.toISOString()]
    );
  }
}

const defaultTtlMs = 24 * 60 * 60 * 1000;
const defaultAbsoluteTtlMs = 30 * 24 * 60 * 60 * 1000;

export function createInMemoryAuthSessionStore(): AuthSessionStore {
  const sessions = new Map<string, AuthSession>();
  return {
    create: (input, options) => {
      const session = createAuthSession(input, options);
      sessions.set(session.sessionId, session);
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

export function createPostgresAuthSessionStore(executor: AuthSessionSqlExecutor): DurableAuthSessionStore {
  return new PostgresAuthSessionStore(executor);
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

function createAuthSession(input: { readonly accountId: string; readonly telegramUserId: string }, options: SessionIssuerOptions): AuthSession {
  const sessionId = options.sessionId ?? createOpaqueSessionId();
  return {
    sessionId,
    accountId: input.accountId,
    telegramUserId: input.telegramUserId,
    createdAt: new Date(options.now.getTime()),
    expiresAt: new Date(options.now.getTime() + (options.ttlMs ?? defaultTtlMs)),
    absoluteExpiresAt: new Date(options.now.getTime() + (options.absoluteTtlMs ?? defaultAbsoluteTtlMs)),
    revokedAt: null
  };
}

function mapAuthSessionRows(rows: unknown): AuthSession[] {
  if (!Array.isArray(rows)) {
    return [];
  }
  return rows.map((row) => {
    const record = row as Record<string, unknown>;
    return {
      sessionId: String(record.session_id),
      accountId: String(record.account_id),
      telegramUserId: String(record.telegram_user_id),
      createdAt: new Date(String(record.created_at)),
      expiresAt: new Date(String(record.expires_at)),
      absoluteExpiresAt: new Date(String(record.absolute_expires_at)),
      revokedAt: record.revoked_at === null || record.revoked_at === undefined ? null : new Date(String(record.revoked_at))
    };
  });
}
