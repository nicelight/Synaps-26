---
description: Execution context for TASK-FT011-001 Congress Chat Access And Messages.
status: active
---
# TASK-FT011-001 Context

## Loaded Inputs
- `AGENTS.md`: specs-first, docs-first, slice/layer/contour micro-check, UTF-8 and non-destructive git rules.
- `.memory-bank/commands/execute.md`: protocol files, status transitions, gates, verification and MB sync.
- `.memory-bank/spec-index.md`, `.memory-bank/index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`.
- `doc/ARCHITECTURE.md`: canonical slice/layer/contour/shared rules.
- `.memory-bank/tasks/backlog.md` and `.memory-bank/tasks/backlog-w2.md`: task card and scheduler state.
- `.memory-bank/features/FT-011-congress-chat.md`, `.memory-bank/epics/EP-004-families-governance.md`, `.memory-bank/tasks/plans/IMPL-FT-011.md`.
- Related family specs/code: `FT-009`, `FT-010`, `family-foundation`, `family-governance`.
- Contracts/testing: `security-and-platform`, `mutation-contract`, `data-model-contract`, `api-contract`, `state-machines-baseline`, `testing/index`, `testing/feature-gates`, `doc/EndpointMap.md` congress section.

## Richer Inputs
- Found: `Source Artifacts`, `Expected Touched Files`, `Tests`, `Quality Gates` in `IMPL-FT-011`.
- Found: task-card dependencies, touched files, tests and verify lines in `backlog-w2`.
- Fallback: no deeper task-specific DTO schema beyond feature/EndpointMap/contracts, so implementation uses existing backend pure domain/application patterns.

## Micro-Check
- Owning slice: `congress-chat`.
- Owning contour: User / Telegram Mini App backend contract.
- Touched layers: domain, application, tests; DB migration if persistent schema is missing.
- Shared extraction: not justified; family membership is read-only boundary input and congress message/access rules are local to `congress-chat`.

## Scope Guard
- Implement only backend `congress-chat` domain/application/tests and migration if needed.
- Do not implement UI, admin/moderation access, auth/session wiring, presentation endpoints or realtime transport.
