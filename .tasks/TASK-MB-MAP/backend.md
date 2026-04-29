---
description: Zonal report for backend during /map-codebase.
status: active
---
# Backend Report

## Evidence
- `backend/src/index.ts` exports backend metadata, DB migration helpers, PostGIS availability SQL and database config helpers.
- `backend/src/slices/metadata.ts` lists 15 MVP slices with `presentation`, `application`, `domain` and `infrastructure` layers.
- Each slice directory exists under `backend/src/slices/<slice>/` with layer placeholders.
- `backend/src/platform/metadata.ts` lists platform capabilities: auth, RBAC, HTTP, errors, idempotency, audit, outbox, realtime-sse, geo, config and telemetry.
- `backend/src/platform/config/database.ts` parses and redacts `DATABASE_URL`.

## Facts
- Backend is a minimal modular layered monolith skeleton aligned with `doc/ARCHITECTURE.md`.
- Product slice behavior is not implemented yet; current slice directories are structural placeholders.
- Current executable backend code is platform/db foundation code, not user-facing HTTP endpoints.

## Needs Verification
- Runtime HTTP server framework and endpoint routing are not present yet.
- Auth/RBAC/idempotency/audit/outbox capability folders exist, but most contain only `.keep` placeholders.
