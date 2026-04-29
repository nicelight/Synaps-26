---
description: Zonal report for tests during /map-codebase.
status: active
---
# Tests Report

## Evidence
- `tests/lint.mjs` checks package scripts, source root presence and UTF-8 without BOM for source/test roots.
- `tests/smoke.test.mjs` checks workspace scripts, compiled module imports and architecture baseline directories.
- `tests/db/migrations.test.mjs` checks deterministic migration ordering, baseline SQL contents, PostGIS availability SQL, database URL parsing/redaction and transaction rollback behavior.
- `tests/db/verify-db.mjs` runs compiled migration SQL against configured PostgreSQL/PostGIS and writes `.tasks/TASK-W0-002/db-verify-result.json`.

## Facts
- The test harness uses Node's built-in `node:test` plus custom scripts, not Jest/Vitest/Playwright.
- Offline build/smoke/migration tests exist.
- Real DB verification is optional at script runtime when no database is configured, but required by the task verification policy for `TASK-W0-002`.

## Needs Verification
- Browser/e2e tests are not implemented yet.
