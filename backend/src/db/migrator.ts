import { migrations } from "./migrations/index.js";
import type { SqlMigration } from "./migrations/index.js";

export interface SqlExecutor {
  execute(sql: string): Promise<void>;
}

export interface SqlQueryExecutor extends SqlExecutor {
  query(sql: string): Promise<readonly Record<string, unknown>[]>;
}

export type MigrationDirection = "up" | "down";

export interface MigrationRunResult {
  readonly applied: readonly string[];
  readonly skipped: readonly string[];
}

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
  executor: SqlQueryExecutor,
  direction: MigrationDirection,
  input: readonly SqlMigration[] = migrations
): Promise<MigrationRunResult> {
  const selected = direction === "up" ? orderedMigrations(input) : [...orderedMigrations(input)].reverse();
  const appliedIds = direction === "up" ? await readAppliedMigrationIds(executor) : new Set<string>();
  const applied: string[] = [];
  const skipped: string[] = [];
  for (const migration of selected) {
    if (direction === "up" && appliedIds.has(migration.id)) {
      skipped.push(migration.id);
      continue;
    }
    await runMigrationInTransaction(executor, migration, direction);
    applied.push(migration.id);
  }
  return { applied, skipped };
}

export async function readAppliedMigrationIds(executor: SqlQueryExecutor): Promise<ReadonlySet<string>> {
  const rows = await executor.query("SELECT id FROM schema_migrations ORDER BY id");
  return new Set(rows.map((row) => String(row.id)));
}

function escapeSqlLiteral(value: string): string {
  return value.replaceAll("'", "''");
}
