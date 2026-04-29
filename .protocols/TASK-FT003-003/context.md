---
description: Execution context for TASK-FT003-003 Status Picker UI.
status: active
---
# TASK-FT003-003 Context

## Loaded Rules And Specs
- `AGENTS.md`: specs-first, UTF-8, no commit, narrow slice scope.
- `.memory-bank/commands/execute.md`: task protocol, backlog state transitions, gates, reports.
- `frontend-skill/GUIDE.md`: mobile-first Telegram Mini App, restrained app UI, low runtime cost.
- `.memory-bank/spec-index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`.
- `doc/ARCHITECTURE.md`, `doc/EndpointMap.md` status-selection sections.
- `.memory-bank/epics/EP-001-foundation-map-presence.md`.
- `.memory-bank/features/FT-003-status-selection.md`.
- `.memory-bank/tasks/plans/IMPL-FT-003.md`.
- `.memory-bank/contracts/api-contract.md`, `.memory-bank/contracts/mutation-contract.md`.
- `.memory-bank/testing/feature-gates.md`.
- Existing code: `frontend/src/features/map/**`, `backend/src/slices/status-selection/**`, status backend tests.

## RICHER Inputs
- Task card exists in `.memory-bank/tasks/backlog-w1.md` with dependencies, touched files, tests and verify text.
- Implementation plan exists in `.memory-bank/tasks/plans/IMPL-FT-003.md`.
- Endpoint contract exists in `doc/EndpointMap.md` for `GET /status-topics` and `POST /characters/me/status`.

## Scope Boundary
- Owning slice: `status-selection`.
- Owning contour: User / Telegram Mini App.
- Touched layers: frontend UI state/rendering and injected mutation client contract.
- Shared extraction: not justified; UI belongs to one capability and remains in `frontend/src/features/status/**`.

## Constraints
- Do not implement auth/session.
- Do not change backend mutation behavior.
- Do not implement map reflection or custom status backend.
- Use explicit injected client/context and safe mock data contract while auth/session is absent.
