---
description: Execution context for TASK-FT013-001 admin RBAC and role changes.
status: active
---
# TASK-FT013-001 Context

## Loaded Inputs
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w3.md`
- `.memory-bank/features/FT-013-admin-geo-and-roles.md`
- `.memory-bank/tasks/plans/IMPL-FT-013.md`
- `.memory-bank/features/FT-004-geo-zones-and-spots.md`
- `.memory-bank/features/FT-012-moderation-and-safety.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `doc/EndpointMap.md`
- `.tasks/TASK-W0-010/*` implementation report
- `.tasks/TASK-FT004-*/*` implementation reports
- `.tasks/TASK-FT012-*/*` relevant implementation reports

## Richer Inputs Found
- Task-card exists in `.memory-bank/tasks/backlog-w3.md`.
- Implementation plan exists in `.memory-bank/tasks/plans/IMPL-FT-013.md`.
- Normative contracts exist for RBAC, operation idempotency, API envelope, data ownership and event payloads.

## Scope Micro-Check
- Owning slice: `admin-geo-and-roles`.
- Owning contour: `Admin`.
- Touched layers: `application`, `presentation`; minimal platform RBAC permission extension.
- Shared extraction: not justified; reuse existing platform RBAC/outbox and FT-004 geo validation contracts.

## Constraints
- HTTP-only cookie session is the working auth/session default.
- Role update must be driven by session RBAC context.
- Important admin mutations require `operation_id` idempotency.
- Role changes and admin geo mutations must produce audit drafts.
- `account.roles_updated` and geo events must follow the existing EventPayloadSpec rows.
- Moderators must not grant moderator/admin roles.
- Broad chat search is out of scope and must remain absent.
- Admin character special fields belong to downstream `TASK-FT013-002` unless only mentioned in redaction/audit constraints.
