---
description: Execution context for TASK-FT002-002 Viewport Character Query.
status: active
---
# TASK-FT002-002 Context

## Loaded Sources
- `AGENTS.md`: specs-first workflow, Docs First, UTF-8/no-BOM, no destructive git, no commit without request.
- `.memory-bank/commands/execute.md`: protocol files, backlog state transition and gates.
- `.memory-bank/tasks/backlog.md` and `.memory-bank/tasks/backlog-w1.md`: task card, ready queue, acceptance targets.
- `.memory-bank/spec-index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`: REQ-004, REQ-005, REQ-006, REQ-024 basis.
- `doc/ARCHITECTURE.md`: modular monolith, `map-presence` slice, User contour, query flow and shared-boundary rules.
- `.memory-bank/features/FT-002-map-presence.md`: beams, max 30 viewport characters, ordering, display/verified split and invisibility.
- `.memory-bank/tasks/plans/IMPL-FT-002.md`: viewport query step and gates.
- `.memory-bank/contracts/security-and-platform.md`: display-location redaction, forbidden `verified_location`, `map.*` payload safety.
- `.memory-bank/contracts/api-contract.md`, `.memory-bank/contracts/data-model-contract.md`, `.memory-bank/contracts/mutation-contract.md`: DTO/query/read-model/mutation constraints.
- `doc/EndpointMap.md`: `/api/v1/map/characters?bbox&zoom&limit=30`, `MapViewportDto`, map-presence errors.
- `.memory-bank/testing/index.md`, `.memory-bank/testing/feature-gates.md`: quality gates and FT-002 minimum tests.
- Existing `backend/src/slices/map-presence/**` and `tests/*map-presence*` from `TASK-FT002-001`.

## Richer Inputs Found
- Task card includes Source via feature/REQs, touched files, tests and verify endpoint target.
- IMPL plan names source artifacts, goals, steps, expected touched files and gates.

## Fallback
- No separate richer task-card file exists beyond `backlog-w1.md`; using task card + FT-002 + contracts + EndpointMap as normative basis.

## Micro-Check
- Owning slice: `map-presence`.
- Owning contour: User / Telegram Mini App query contour.
- Touched layers: `application`, `presentation`, minimal `infrastructure` read repository contract; no domain mutation.
- Shared extraction: not justified; viewport visibility/order/redaction rules are FT-002-local and not a proven repeated primitive.
