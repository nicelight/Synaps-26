---
description: Zonal report for data and persistence during /map-codebase.
status: active
---
# Data Report

## Evidence
- `backend/src/db/migrations/0001_platform_baseline.ts` enables PostGIS and pgcrypto.
- The baseline migration creates `schema_migrations`, `operation_log` and `outbox_events`.
- `backend/src/db/migrator.ts` orders migrations, builds up/down SQL plans and runs one migration in a transaction.
- `backend/src/db/postgis.ts` exposes `SELECT PostGIS_Full_Version() AS postgis_full_version`.
- `.memory-bank/bugs/BUG-W0-002-DB-VERIFY.md` records missing real PostgreSQL/PostGIS verification.

## Facts
- Persistence implementation exists only for platform migration/idempotency/outbox foundation.
- No slice-owned domain tables are implemented yet.
- Real database verification remains blocked when `DATABASE_URL` or `psql` is unavailable.

## Needs Verification
- The SQL has offline tests, but an empty PostgreSQL/PostGIS database run is still required before unblocking DB-dependent tasks.
