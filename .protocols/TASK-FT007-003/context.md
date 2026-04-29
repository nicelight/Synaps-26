---
description: Execution context for TASK-FT007-003 District Chat UI.
status: active
---
# TASK-FT007-003 Context

## Loaded Inputs
- `AGENTS.md`: Specs-first, Docs First, UTF-8, no commit without request.
- `.memory-bank/commands/execute.md`: protocol files, backlog state transitions, gates, evidence.
- `frontend-skill/GUIDE.md`: mobile-first Telegram Mini App, restrained app UI, safe areas, low runtime cost.
- `.memory-bank/spec-index.md`: normative docs router.
- `.memory-bank/product.md`, `.memory-bank/requirements.md`: REQ-011 district chat.
- `doc/ARCHITECTURE.md`: slice/layer/contour boundaries.
- `.memory-bank/epics/EP-002-local-communication.md`: district chat AC.
- `.memory-bank/features/FT-007-district-chat.md`: persistent district chat and write access edge cases.
- `.memory-bank/tasks/plans/IMPL-FT-007.md`: UI step and quality gates.
- `.memory-bank/tasks/backlog.md`, `.memory-bank/tasks/backlog-w2.md`: task card and queue status.
- `doc/EndpointMap.md` section 8: `/districts/current`, `/districts/{district_id}/chat/messages`.
- `.memory-bank/contracts/api-contract.md`, `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/data-model-contract.md`, `.memory-bank/states/state-machines-baseline.md`.
- Existing frontend model files under `frontend/src/features/map/**` and `frontend/src/features/status/**`.
- Existing district backend contracts/code under `backend/src/slices/district-chat/**`.
- Existing e2e/static test style under `tests/e2e/**`.

## RICHER Inputs
- Source Artifacts: `FT-007`, `data-model-contract`, `feature-gates` from `IMPL-FT-007`.
- Constraints: task card limits scope to `frontend/src/features/district-chat/**` and `tests/e2e/district-chat/**`; user additionally allows protocol/task reports and backlog status updates.
- Verification Targets: e2e/static tests for write allowed inside district, blocked after leaving; user-specified send-denied animation/text model and denied states.

## Architecture Micro-Check
- Owning slice: `district-chat`.
- Owning contour: User contour / Telegram Mini App.
- Touched layers: frontend presentation/UI model and e2e/static tests only.
- Shared extraction: not justified; UI state, copy and client contract belong to one capability slice.

## Out Of Scope
- Backend auth/session.
- District write backend changes.
- Map UI changes.
- Realtime/SSE behavior.
- Direct geolocation/browser API access.
