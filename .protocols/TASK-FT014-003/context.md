---
description: Execution context for TASK-FT014-003 Mini-Game UI Trust Warnings.
status: active
---
# TASK-FT014-003 Context

## Loaded Sources
- `AGENTS.md`
- `C:\Users\Acer\.config\opencode\skills\frontend-skill\GUIDE.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`
- `.memory-bank/features/FT-014-local-minigame-foundation.md`
- `.memory-bank/tasks/plans/IMPL-FT-014.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w3.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/feature-gates.md`
- Backend reference: `backend/src/slices/local-minigame-foundation/**` via targeted search, and mini-game tests.

## Richer Inputs
- Task card fields found in `.memory-bank/tasks/backlog-w3.md`: Source task id, status, dependencies, touched files, tests, verify and docs.
- IMPL plan found in `.memory-bank/tasks/plans/IMPL-FT-014.md`.
- Normative feature acceptance in `.memory-bank/features/FT-014-local-minigame-foundation.md`.
- State rules found in `.memory-bank/states/state-machines-baseline.md`.
- Security/EventPayloadSpec row `mini_game.*` found in `.memory-bank/contracts/security-and-platform.md`.

## Scope
- Owning slice: `local-minigame-foundation`.
- Owning contour: User / Telegram Mini App.
- Touched layers: frontend presentation/UI model and e2e/static tests.
- No shared extraction: warning copy, room lifecycle UI state and mock client are feature-local.

## Invariants
- Restricted trust shows a warning for self and opponent.
- MVP participation remains allowed; UI warnings must not disable create/join/start/leave/cancel actions.
- UI must model room lifecycle actions where relevant: create, join, start, leave, cancel.
- No gameplay, rewards, external services, auth/session, backend changes or blocking participation logic.
- Use injected clients/context only; no direct browser geolocation access.
- Mobile-first Telegram Mini App layout with safe-area handling and low runtime cost.
