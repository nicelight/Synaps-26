---
description: Execution context for TASK-FT012-003 Moderator Report Context Grants.
status: active
---
# TASK-FT012-003 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`
- `.memory-bank/features/FT-012-moderation-and-safety.md`
- `.memory-bank/tasks/plans/IMPL-FT-012.md`
- `.memory-bank/tasks/backlog-w3.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/runbooks/moderation-case-access.md`
- `doc/EndpointMap.md`
- `.tasks/TASK-FT012-001/*`
- `.tasks/TASK-FT012-002/*`
- existing moderation/chat code and tests under `backend/src/slices/*chat*`, `backend/src/slices/moderation-and-safety`, `tests/**`.

## Richer Inputs
- Backlog card fields found: source status, dependencies, touched files, tests, verify target and docs target.
- IMPL plan found with source artifacts, expected touched files, tests and quality gates.
- Runbook and security contract define mandatory case-bound access semantics.

## Architecture Micro-Check
- Owning slice: `moderation-and-safety`.
- Contour: Moderator/Admin operational contour.
- Touched layers: `application`, `presentation`, tests and protocol/docs; no persistence migration needed.
- Shared extraction: not justified; implementation consumes existing platform RBAC/audit primitives and stays local to moderation.

## Key Invariants
- Staff chat bodies are private by default.
- Retrieval requires active `moderation_case_grants` scope and report-review RBAC.
- Empty grant scope never means wildcard.
- Broad chat search and arbitrary whisper/conversation lookup are denied.
- Safe DTOs must exclude exact location, Telegram auth/session data, internal notes and expired media URLs.
