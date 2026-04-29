---
description: Execution plan for TASK-W0-002 Database Migration Foundation.
status: active
---
# TASK-W0-002 Plan

## Inputs
- Richer inputs found: none.
- Fallback basis: backlog task card, REQ-006, REQ-007, REQ-021, REQ-024, REQ-027, architecture shared-boundary rules, data/security/mutation contracts.

## Plan
1. Add minimal `DATABASE_URL` config parsing without logging secrets.
2. Add migration discovery/order and pure SQL migration planning for deterministic offline tests.
3. Add baseline SQL migration for platform extensions/tables: PostGIS extension, migration ledger, operation log, outbox events.
4. Add a DB runner that can apply/revert migrations and verify PostGIS only when a real `DATABASE_URL` is configured.
5. Add tests under `tests/db/**` for up/down smoke, PostGIS SQL/check command behavior, and transaction semantics.
6. Add npm DB-specific command and run required gates.
7. Update Memory Bank docs/changelog and write implementation final report.

## Non-Goals
- No slice-specific product tables.
- No ORM or broad repository abstraction.
- No fake success for unavailable PostgreSQL/PostGIS.
