export interface DatabaseConfig {
  readonly databaseUrl: string | null;
}

export function parseDatabaseConfig(env: Record<string, string | undefined>): DatabaseConfig {
  const rawUrl = env.DATABASE_URL?.trim();
  if (!rawUrl) {
    return { databaseUrl: null };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL");
  }

  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    throw new Error("DATABASE_URL must use postgres:// or postgresql://");
  }

  return { databaseUrl: rawUrl };
}

export function redactDatabaseUrl(databaseUrl: string): string {
  const parsed = new URL(databaseUrl);
  if (parsed.password) {
    parsed.password = "***";
  }
  if (parsed.username) {
    parsed.username = "***";
  }
  return parsed.toString();
}
