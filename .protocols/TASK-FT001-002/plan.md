---
description: Execution plan for TASK-FT001-002 Account Character Onboarding Domain.
status: active
---
# TASK-FT001-002 Plan

## Steps
1. Mark backlog card `ready -> in_progress`.
2. Add slice-local domain rules for nickname, gender, avatar fallback, initial skill state and onboarding completion checks.
3. Add minimal application service for Account/Character creation and onboarding state evaluation with `operation_id` requirement.
4. Add slice-owned DB migration for account, character profile and onboarding foundation tables.
5. Export new backend APIs from `backend/src/index.ts` as code-level contracts, without HTTP endpoints.
6. Add Node unit/integration tests for domain, application and migration SQL.
7. Run `npm run lint`, `npm run typecheck`, `npm test`; run `npm run db:verify` if `DATABASE_URL` is available.
8. On PASS, update Memory Bank changelog, backlog/router counts and task reports.

## Fallback Notes
- Richer task fields are partially present in task card and plan; no separate endpoint-specific DTO spec is available, so implementation stays below HTTP endpoint layer.
- `starting status` remains an opaque required reference because status-selection owns status presets and ongoing status rules.
