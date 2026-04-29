---
description: Execution context for TASK-FT013-003.
status: final
---
# TASK-FT013-003 Context

## Loaded Inputs
- `AGENTS.md`, `.memory-bank/commands/execute.md`, `.memory-bank/mbb/index.md`, `.memory-bank/spec-index.md`, `.memory-bank/index.md`.
- Core specs: `.memory-bank/product.md`, `.memory-bank/requirements.md`, `doc/ARCHITECTURE.md`, `doc/EndpointMap.md`.
- Task/card docs: `.memory-bank/tasks/backlog.md`, `.memory-bank/tasks/backlog-w3.md`, `.memory-bank/tasks/plans/IMPL-FT-013.md`, `.memory-bank/features/FT-013-admin-geo-and-roles.md`, `.memory-bank/features/FT-004-geo-zones-and-spots.md`, `.memory-bank/features/FT-012-moderation-and-safety.md`.
- Contracts: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/api-contract.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/contracts/data-model-contract.md`.
- Prior evidence: `TASK-FT013-001` implementation/red-fix/red-verify reports, `TASK-FT013-002` implementation/red-verify reports, `TASK-FT004-001` implementation/red-verify evidence, FT-012 moderation reports.

## Scope Decision
- Owning slice: `admin-geo-and-roles`.
- Contour: Web Admin / Admin contour.
- Touched layers: backend `application`/`presentation`, platform RBAC read permission, `frontend-admin` adapter, tests and Memory Bank docs.
- Shared extraction: not justified; only a narrow RBAC permission was added to platform because RBAC is an allowed platform primitive.

## Invariants
- HTTP-only cookie session remains the default; no bearer/localStorage path added.
- Admin geo mutations preserve `operation_id`, audit drafts and FT-004 district/spot validation reuse.
- Moderator can read grouped geo locations but cannot mutate geo or roles.
- No broad chat search, no moderator escalation, no public leak of admin-only character fields.
