---
description: TASK-W0-002 verification initially failed because empty PostgreSQL/PostGIS migration evidence was missing.
status: archived
bug_status: closed
---
# BUG-W0-002-DB-VERIFY

## Summary
- `TASK-W0-002` was re-verified successfully after switching local verification from `postgres` to the project user `synaps_dev` and removing extension drops from the application down migration.

## Impact
- Runtime compatibility with the configured local PostgreSQL/PostGIS database is proven for the platform baseline migration.

## Resolution
- `.env` local app `DATABASE_URL` now uses the project DB user `synaps_dev` instead of `postgres`.
- `0001_platform_baseline` no longer drops `postgis`/`pgcrypto` in the down migration because these database-level extensions may be owned by an admin role.
- `npm run db:verify` passed. New runs write the result to `dist/db-verify/db-verify-result.json`.
