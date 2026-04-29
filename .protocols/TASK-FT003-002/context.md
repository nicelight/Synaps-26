---
description: Execution context for TASK-FT003-002 Current Status Mutation.
status: active
---
# TASK-FT003-002 Context

## Loaded Inputs
- `AGENTS.md`: specs-first, Docs First, slice/layer/contour micro-check.
- `.memory-bank/commands/execute.md`: protocol, gates and MB-SYNC workflow.
- `.memory-bank/tasks/backlog.md` and `.memory-bank/tasks/backlog-w1.md`: task status, dependencies and verification targets.
- `.memory-bank/spec-index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`: normative routing and REQ-008/REQ-021/REQ-023.
- `doc/ARCHITECTURE.md`: `status-selection` slice, User contour, layered monolith boundaries.
- `.memory-bank/features/FT-003-status-selection.md`: topics/presets and custom status gate.
- `.memory-bank/tasks/plans/IMPL-FT-003.md`: implementation plan and gates.
- `.memory-bank/contracts/api-contract.md`, `mutation-contract.md`, `security-and-platform.md`, `data-model-contract.md`: DTO/error/idempotency/outbox/data ownership rules.
- `doc/EndpointMap.md`: `/api/v1/characters/me/status`, `SetCharacterStatusRequest`, `CharacterSocialStateResponse`, `character.status_updated`, `CUSTOM_STATUS_LOCKED`.
- `.memory-bank/architecture/codebase-baseline.md` and current `backend/src/slices/status-selection/**` from TASK-FT003-001.

## Scope
- Owning slice: `status-selection`.
- Owning contour: User / Telegram Mini App backend API contract.
- Touched layers: `domain`, `application`, `presentation`; tests and task/protocol docs.
- Shared extraction: not justified; status gate and mutation DTOs are slice-local. Existing platform outbox contract helpers are reused only as boundary primitives.

## Fallbacks
- No auth/session, friendship or family repositories are present. The mutation contract therefore requires explicit authorized actor and eligibility input instead of reading neighboring slices.
- No persistence repository is implemented; the task creates pure draft/result contracts and in-memory idempotency draft helpers only for tests.
