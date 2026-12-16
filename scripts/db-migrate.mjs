import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const root = process.cwd();
await loadDotEnv(path.join(root, ".env"));
const backend = await import(pathToFileURL(path.join(root, "dist/backend/src/index.js")).href);

const config = backend.parseDatabaseConfig(process.env);
if (!config.databaseUrl) {
  throw new Error("DATABASE_URL is required for db:migrate");
}

const psqlVersion = spawnSync("psql", ["--version"], { encoding: "utf8" });
if (psqlVersion.status !== 0) {
  throw new Error("psql CLI is required for db:migrate");
}

const executor = createPsqlExecutor(config.databaseUrl);
const result = await backend.runMigrations(executor, "up");
console.log(`DB migrations complete: applied=${result.applied.length}, skipped=${result.skipped.length}`);
if (result.applied.length > 0) {
  console.log(`Applied: ${result.applied.join(", ")}`);
}
if (result.skipped.length > 0) {
  console.log(`Skipped: ${result.skipped.join(", ")}`);
}

function createPsqlExecutor(databaseUrl) {
  let transactionStatements = null;

  return {
    async execute(sql) {
      if (sql === "BEGIN") {
        transactionStatements = [sql];
        return;
      }
      if (transactionStatements !== null) {
        transactionStatements.push(sql);
        if (sql === "ROLLBACK") {
          transactionStatements = null;
          return;
        }
        if (sql !== "COMMIT") {
          return;
        }
      }

      const statements = transactionStatements ?? [sql];
      transactionStatements = null;
      const directory = await mkdtemp(path.join(tmpdir(), "synaps-migration-"));
      const sqlFile = path.join(directory, "statement.sql");
      try {
        await writeFile(sqlFile, `${statements.join(";\n")};\n`, "utf8");
        runPsql(databaseUrl, ["-v", "ON_ERROR_STOP=1", "-f", sqlFile]);
      } finally {
        await rm(directory, { force: true, recursive: true });
      }
    },
    async query(sql) {
      if (sql === "SELECT id FROM schema_migrations ORDER BY id" && !(await schemaMigrationsExists(databaseUrl))) {
        return [];
      }

      const output = runPsql(databaseUrl, ["-v", "ON_ERROR_STOP=1", "-A", "-t", "-c", sql]);
      return output
        .split(/\r?\n/)
        .filter((line) => line.length > 0)
        .map((id) => ({ id }));
    }
  };
}

async function schemaMigrationsExists(databaseUrl) {
  const output = runPsql(databaseUrl, [
    "-v",
    "ON_ERROR_STOP=1",
    "-A",
    "-t",
    "-c",
    "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'schema_migrations')"
  ]);
  return output.trim() === "t";
}

function runPsql(databaseUrl, args) {
  const result = spawnSync("psql", [databaseUrl, ...args], {
    encoding: "utf8",
    env: { ...process.env, PGPASSWORD: process.env.PGPASSWORD ?? "" }
  });
  if (result.status !== 0) {
    if (typeof result.stderr === "string") {
      process.stderr.write(scrub(result.stderr));
    }
    throw new Error(result.error?.message ?? "psql command failed");
  }
  return result.stdout ?? "";
}

function scrub(value) {
  return value.replaceAll(process.env.DATABASE_URL ?? "", "[DATABASE_URL]");
}

async function loadDotEnv(filePath) {
  let content;
  try {
    content = await readFile(filePath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return;
    }
    throw error;
  }

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const separator = line.indexOf("=");
    if (separator === -1) {
      continue;
    }
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim().replace(/^['\"]|['\"]$/g, "");
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}
