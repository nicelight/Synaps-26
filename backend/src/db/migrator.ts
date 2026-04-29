import { migrations } from "./migrations/index.js";
import type { SqlMigration } from "./migrations/index.js";

export interface SqlExecutor {
  execute(sql: string): Promise<void>;
}

export type MigrationDirection = "up" | "down";

export function orderedMigrations(input: readonly SqlMigration[] = migrations): readonly SqlMigration[] {
  const ids = new Set<string>();
  for (const migration of input) {
    if (ids.has(migration.id)) {
      throw new Error(`Duplicate migration id: ${migration.id}`);
    }
    ids.add(migration.id);
  }
  return [...input].sort((left, right) => left.id.localeCompare(right.id));
}

export function migrationSqlPlan(direction: MigrationDirection, input: readonly SqlMigration[] = migrations): readonly string[] {
  const sorted = orderedMigrations(input);
  const selected = direction === "up" ? sorted : [...sorted].reverse();
  return selected.flatMap((migration) => direction === "up" ? migration.up : migration.down);
}

export async function runMigrationInTransaction(
  executor: SqlExecutor,
  migration: SqlMigration,
  direction: MigrationDirection
): Promise<void> {
  await executor.execute("BEGIN");
  try {
    if (direction === "down") {
      await executor.execute(`DELETE FROM schema_migrations WHERE id = '${migration.id}'`);
    }
    for (const statement of direction === "up" ? migration.up : migration.down) {
      await executor.execute(statement);
    }
    if (direction === "up") {
      await executor.execute(
        `INSERT INTO schema_migrations (id, description) VALUES ('${migration.id}', '${escapeSqlLiteral(migration.description)}') ON CONFLICT (id) DO NOTHING`
      );
    }
    await executor.execute("COMMIT");
  } catch (error) {
    await executor.execute("ROLLBACK");
    throw error;
  }
}

export async function runMigrations(
  executor: SqlExecutor,
  direction: MigrationDirection,
  input: readonly SqlMigration[] = migrations
): Promise<void> {
  const selected = direction === "up" ? orderedMigrations(input) : [...orderedMigrations(input)].reverse();
  for (const migration of selected) {
    await runMigrationInTransaction(executor, migration, direction);
  }
}

function escapeSqlLiteral(value: string): string {
  return value.replaceAll("'", "''");
}
