---
description: Execution context for TASK-FT005-003 Glade Chat UI.
status: active
---
# TASK-FT005-003 Context

## Scope
- Task: `TASK-FT005-003` Glade Chat UI.
- Owning slice: `glade-chat`.
- Contour: User / Telegram Mini App.
- Touched layers: frontend presentation/app helpers and e2e tests.
- Shared extraction: not justified; UI state/rendering stays local to `frontend/src/features/glade-chat/**`.

## Loaded Inputs
- `AGENTS.md`
- `C:/Users/Acer/.config/opencode/skills/frontend-skill/GUIDE.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/epics/EP-002-local-communication.md`
- `.memory-bank/features/FT-005-glade-chat.md`
- `.memory-bank/tasks/plans/IMPL-FT-005.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w2.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `doc/EndpointMap.md` glade-chat section

## Richer Inputs
- Task card fields found: dependencies, touched files, tests, verify target, docs.
- Implementation plan found: `IMPL-FT-005` goals, steps, quality gates and UAT.
- Contract inputs found: EndpointMap glade endpoints/errors/events, security media TTL/no raw URL after expiry, state-machine close prompt/pin/media rules.

## Constraints
- Implement only `TASK-FT005-003`.
- No backend changes, admin search, auth/session, realtime transport, direct geolocation, or media upload backend.
- Use injected clients/context.
- Keep mobile-first Telegram Mini App UI restrained and low runtime cost.
