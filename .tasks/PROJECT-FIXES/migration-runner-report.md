# Migration Runner Ledger Fix Report

Date: 2026-04-29

## Scope
- Closed the migration runner finding that `runMigrations` wrote `schema_migrations` but did not read it before applying `up` migrations.
- Added a production migration entrypoint through `npm run db:migrate` without adding npm dependencies.
- Preserved existing low-level `runMigrationInTransaction` behavior for tests and explicit one-migration execution.

## Changes
- `backend/src/db/migrator.ts`: added `SqlQueryExecutor`, `readAppliedMigrationIds`, `MigrationRunResult`, and ledger-aware `up` skip behavior in `runMigrations`.
- `scripts/db-migrate.mjs`: added a small `psql` CLI-backed migration command that loads `.env`, requires `DATABASE_URL`, checks `psql`, handles missing clean-db `schema_migrations`, buffers each migration transaction into one `psql -f` execution, then calls the real runner.
- `package.json`: added `db:migrate`.
- `tests/db/migrations.test.mjs`: added fake-executor coverage for partial and full rerun skips and package script exposure.
- `.memory-bank/architecture/codebase-baseline.md`, `.memory-bank/changelog.md`, `bug_findings.md`: documented the closed/partially closed finding and residual production-readiness scope.

## Verification
- `npm run lint` passed.
- `npm run typecheck` passed.
- `npm test` passed.
- `npm run db:verify` passed against configured PostgreSQL/PostGIS.

## Notes
- The broader production-readiness concerns around isolated DB provisioning, CI/deploy pipeline and rollback policy remain out of scope for this KISS fix.
- The worktree contained many pre-existing unrelated modifications; this change did not revert or normalize them.
