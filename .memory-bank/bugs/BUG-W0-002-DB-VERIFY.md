---
description: TASK-W0-002 verification initially failed because empty PostgreSQL/PostGIS migration evidence was missing.
status: closed
---
# BUG-W0-002-DB-VERIFY

## Summary
- `TASK-W0-002` was re-verified successfully after switching local verification from `postgres` to the project user `synaps_dev` and removing extension drops from the application down migration.
- The available `.tasks/TASK-W0-002/db-verify-result.json` artifact records `status: passed`.

## Impact
- Runtime compatibility with the configured local PostgreSQL/PostGIS database is proven for the platform baseline migration.
- Downstream tasks that depend only on `TASK-W0-001` and `TASK-W0-002` may proceed when otherwise ready.

## Resolution
- `.env` local app `DATABASE_URL` now uses the project DB user `synaps_dev` instead of `postgres`.
- `0001_platform_baseline` no longer drops `postgis`/`pgcrypto` in the down migration because these database-level extensions may be owned by an admin role.
- `npm run db:verify` passed and updated `.tasks/TASK-W0-002/db-verify-result.json`.
