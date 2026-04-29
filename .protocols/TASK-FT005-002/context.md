# TASK-FT005-002 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/architecture/slice-boundaries.md`
- `.memory-bank/architecture/codebase-baseline.md`
- `.memory-bank/epics/EP-002-local-communication.md`
- `.memory-bank/features/FT-005-glade-chat.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w2.md`
- `.memory-bank/tasks/plans/IMPL-FT-005.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`

## Richer Inputs
- Task card found in `.memory-bank/tasks/backlog-w2.md`.
- IMPL plan found in `.memory-bank/tasks/plans/IMPL-FT-005.md`.
- EventPayloadSpec row found: `glade_chat.*` in `.memory-bank/contracts/security-and-platform.md`.
- No separate task-specific contract file found; fallback uses FT-005 + contracts + state baseline.

## Scope Boundary
- Owning slice: `glade-chat`.
- Contour: User contour for chat behavior; Internal Event contour for safe outbox drafts.
- Touched layers: `domain`, `application`; platform outbox helper/tests only if needed.
- Shared extraction: not justified for glade lifecycle, messaging, pins or media TTL. Platform outbox helpers may be reused only as generic payload safety primitives.

## Explicit Non-Scope
- No UI.
- No admin search.
- No persistence repository beyond pure drafts/contracts.
- No realtime transport.
