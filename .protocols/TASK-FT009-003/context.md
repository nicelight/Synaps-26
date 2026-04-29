---
description: Execution context for TASK-FT009-003 Family UI.
status: active
---
# TASK-FT009-003 Context

## Loaded Inputs
- `AGENTS.md`: specs-first, Memory Bank routing, UTF-8, no commits without request.
- `.memory-bank/commands/execute.md`: task protocol, backlog status sync, gates and verification reports.
- `.memory-bank/spec-index.md`, `.memory-bank/index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`: REQ-014/REQ-021 family scope.
- `doc/ARCHITECTURE.md`: `family-foundation` slice, User/Telegram Mini App contour, seed/bootstrap stays infrastructure-only and no client authority for exact actions.
- `.memory-bank/epics/EP-004-families-governance.md`: family foundation acceptance.
- `.memory-bank/features/FT-009-family-foundation.md`: exactly `5` founders, `10` full-mesh pairs, verified-location backend-only creation checks, `Государство` system family seed, white MVP family type, `7` day leave request.
- `.memory-bank/tasks/plans/IMPL-FT-009.md`: family creation/membership/leave plan and gates.
- `.memory-bank/tasks/backlog.md`, `.memory-bank/tasks/backlog-w2.md`: TASK-FT009-003 card and scheduler state.
- `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/states/state-machines-baseline.md`: operation_id, family.* payload privacy, location proof non-exposure, leave states.
- `doc/EndpointMap.md`: `/families`, `/families/check-founders`, `/families/{family_id}/invites`, invite accept, leave request/cancel endpoints.
- Existing DB seed/migration/testing patterns: `backend/src/db/seeds/status-selection.ts`, `backend/src/slices/status-selection/infrastructure/status-topic-seed.ts`, `backend/src/db/migrations/0007_family_foundation.ts`, `tests/db/migrations.test.mjs`, `tests/db/verify-db.mjs`.
- `frontend-skill` guide: mobile-first Mini App, restrained app UI, low runtime cost, no heavy dependencies.

## Scope Decision
- Owning slice: `family-foundation`.
- Owning contour: User / Telegram Mini App.
- Touched layers: frontend feature render/command model, family-foundation infrastructure seed and deterministic tests.
- Shared extraction: not justified; seed belongs to family-foundation and is re-exported through the existing DB seed mechanism.
- Explicit exclusions: runtime admin/governance/session behavior, congress UI/runtime, auth/session wiring, direct geolocation.

## Drift / Constraint Notes
- Earlier frontend-only run left backend seed acceptance non-terminal. This follow-up implements only that missing backend seed item and preserves existing UI work.
