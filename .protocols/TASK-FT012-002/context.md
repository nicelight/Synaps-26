---
description: Execution context for TASK-FT012-002.
status: final
---
# TASK-FT012-002 Context

## Loaded Inputs
- `AGENTS.md`, `.memory-bank/commands/execute.md`, `.memory-bank/mbb/index.md`, `.memory-bank/spec-index.md`, `.memory-bank/index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`, `doc/ARCHITECTURE.md`.
- `.memory-bank/features/FT-012-moderation-and-safety.md`, `.memory-bank/tasks/plans/IMPL-FT-012.md`, `.memory-bank/tasks/backlog.md`, `.memory-bank/tasks/backlog-w3.md`.
- `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/api-contract.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/contracts/data-model-contract.md`, `.memory-bank/runbooks/moderation-case-access.md`, `doc/EndpointMap.md` moderation/admin sections.
- `TASK-W0-010` implementation/red-verification reports confirming HTTP-only cookie session as current default.
- `TASK-FT012-001` implementation/red-verification/handoff evidence confirming reports, block/unblock command foundation and bounded report-context grant scope.

## Scope Decision
- Owning slice: `moderation-and-safety`.
- Integration slice: `map-presence` consumes caller-provided visibility hooks; it does not own block business rules.
- Contours: User map query and user block/unblock behavior.
- Touched layers: moderation domain decision logic; map-presence application visibility filtering; unit/integration tests; Memory Bank/protocol docs.
- Shared extraction: not justified. The block graph policy stays local to `moderation-and-safety`; `map-presence` only accepts primitive visibility hook facts.

## Constraints Preserved
- HTTP-only cookie session remains the working auth default from `TASK-W0-010`.
- Case/grant-scoped moderation access is preserved; no staff content retrieval or broad chat search was added.
- Outbox/audit payloads for existing block commands remain safe and unchanged.
