---
description: Execution plan for TASK-FT013-002 Admin Character Changes.
status: final
---
# TASK-FT013-002 Plan

## Plan
1. Extend admin application commands with admin-only character gender and enlightened mutations.
2. Add safe character outbox/audit drafts and public DTO redaction coverage.
3. Add presentation handlers and route metadata for `/admin/characters/{character_id}/gender` and `/admin/characters/{character_id}/enlightened`.
4. Add minimal `frontend-admin` character action contracts.
5. Add admin tests for RBAC denial, `bot` gender, enlightened flag, idempotency, audit/outbox and public redaction.
6. Update protocols, reports, backlog and Memory Bank changelog/baseline.
7. Run quality gates.

## Fallback
- No fallback was needed beyond the task card plus feature/contracts because richer inputs were present.

## EventPayloadSpec Basis
- `character.*` row in `.memory-bank/contracts/security-and-platform.md` covers `character.profile_updated` and `character.enlightened_updated` with safe character id/public fields/revision and no exact location/auth/private fields.
