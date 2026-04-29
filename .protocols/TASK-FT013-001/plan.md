---
description: Execution plan for TASK-FT013-001 admin RBAC and role changes.
status: active
---
# TASK-FT013-001 Plan

## Plan
1. Mark backlog card as `in_progress`.
2. Add `admin.geo.mutate` RBAC permission mapped to `geo_admin`, `admin`, `super_admin`.
3. Add `admin-geo-and-roles` application contracts for role updates and geo mutation foundation.
4. Add presentation handlers with API error envelopes for role update and representative admin geo commands.
5. Add integration/presentation tests for admin-only role update, moderator denial, idempotency, audit/outbox and FT-004 validation reuse.
6. Update report artifacts, backlog and changelog.
7. Run required gates.

## Fallback
- No separate task-card file exists beyond backlog-w3 entry; using task-card + FT-013 + IMPL-FT-013 + normative contracts as execution basis.

## Verification Targets
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run db:verify` only if DB changed.
