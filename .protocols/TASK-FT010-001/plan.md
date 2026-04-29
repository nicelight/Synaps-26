---
description: Execution plan for TASK-FT010-001 Family Vote Domain.
status: active
---
# TASK-FT010-001 Plan

## Plan
1. Add `family-governance` domain model for council validity, proposal authorization, ballots and vote resolution.
2. Add application command layer with actor-scoped `operation_id` idempotency and safe `family.vote_*` outbox drafts.
3. Add migration for family vote persistence if current schema lacks owned `FamilyVote` tables.
4. Add unit, integration and EventPayloadSpec tests for thresholds, blocked council, role constraints, idempotency and safe payloads.
5. Run required gates and update Memory Bank/backlog only after PASS.

## Fallbacks
- Rich task fields were present in backlog card and IMPL plan; no classic-only fallback required.
