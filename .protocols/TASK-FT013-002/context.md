---
description: Execution context for TASK-FT013-002 Admin Character Changes.
status: final
---
# TASK-FT013-002 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `doc/EndpointMap.md`
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`
- `.memory-bank/features/FT-013-admin-geo-and-roles.md`
- `.memory-bank/features/FT-004-geo-zones-and-spots.md`
- `.memory-bank/features/FT-012-moderation-and-safety.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w3.md`
- `.memory-bank/tasks/plans/IMPL-FT-013.md`
- `.tasks/TASK-FT013-001/*`
- `.tasks/TASK-FT012-003/*`
- Existing admin/account/frontend-admin code and admin tests.

## Richer Inputs
- Task card found in `.memory-bank/tasks/backlog-w3.md` with Source/Tests/Verify/Docs fields.
- Related implementation plan found in `.memory-bank/tasks/plans/IMPL-FT-013.md`.
- Prior red-verification for `TASK-FT013-001` is PASS after geo disable red-fix.

## Scope Micro-Check
- Owning slice: `admin-geo-and-roles`.
- Owning contour: Web Admin / Admin contour.
- Touched layers: application and presentation; minimal Web Admin frontend contract; platform RBAC permission extension.
- Shared extraction: not justified. Only platform RBAC permission is extended; character mutation behavior stays local to `admin-geo-and-roles`.

## Constraints
- HTTP-only cookie session remains the working default.
- Preserve RBAC/session, actor-scoped `operation_id`, audit and EventPayloadSpec allowlists.
- Do not add broad chat search.
- Do not allow moderator escalation or moderator character special-field mutation.
- Reuse existing onboarding gender validation where applicable.
- No DB migration unless persistence changes are introduced.
