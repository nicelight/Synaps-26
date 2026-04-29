---
description: Execution context for TASK-FT012-001.
status: final
---
# TASK-FT012-001 Context

## Loaded Inputs
- `AGENTS.md`, `.memory-bank/commands/execute.md`, `.memory-bank/mbb/index.md`, `.memory-bank/spec-index.md`, `doc/ARCHITECTURE.md`, `.memory-bank/index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`.
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`, `.memory-bank/features/FT-012-moderation-and-safety.md`, `.memory-bank/tasks/plans/IMPL-FT-012.md`, `.memory-bank/tasks/backlog.md`, `.memory-bank/tasks/backlog-w3.md`.
- `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/api-contract.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/contracts/data-model-contract.md`, `.memory-bank/runbooks/moderation-case-access.md`, `.memory-bank/testing/feature-gates.md`, `doc/EndpointMap.md` moderation/admin sections.
- `TASK-W0-010` implementation/docs/red-verification reports confirming HTTP-only cookie session default.
- `.tasks/TASK-FT012-001/TASK-FT012-001-S-RED-VERIFY-final-report-code-01.md`: semantic-fail requiring report-context grant scope to be derived from report evidence, not arbitrary `conversation_ids` or `participant_ids`.

## Scope Decision
- Owning slice: `moderation-and-safety`.
- Contours: User for report/block/unblock; Moderator/Admin for report status and case grant foundation.
- Touched layers: domain, application, presentation, infrastructure migration; platform RBAC primitive only.
- Shared extraction: no moderation business rules moved to shared; only minimal session RBAC helper lives under allowed platform boundary.

## Red-Fix Scope Decision
- Owning slice remains `moderation-and-safety`.
- Contour: Moderator/Admin case access.
- Touched layers: domain/application invariants, DB migration guard and tests; no new shared code.
- Effective report-context grant scope is bounded to report evidence: attached report conversation/type when present, reporter/target participants and `24h` max TTL.
