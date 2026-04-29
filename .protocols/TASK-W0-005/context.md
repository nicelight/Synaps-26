---
description: Context loaded for TASK-W0-005 Map Provider ADR.
status: active
---
# TASK-W0-005 Context

## Task
- TASK-ID: `TASK-W0-005`
- Scope: docs/ADR only; no runtime code.
- Backlog card: `.memory-bank/tasks/backlog.md` lines for `TASK-W0-005`.

## Richer Inputs Found
- Task card fields: `Feature`, `REQs`, `Touched files`, `Tests`, `Verify`, `Docs`.
- Feature doc: `.memory-bank/features/FT-002-map-presence.md`.
- Epic doc: `.memory-bank/epics/EP-001-foundation-map-presence.md`.
- Contracts/testing docs: security/platform contract, API contract, data-model contract, testing index, feature gates.
- Architecture docs: `doc/ARCHITECTURE.md`, `.memory-bank/architecture/codebase-baseline.md`.
- Operational status: `.protocols/AUTONOMOUS-RUN/status.md`.

## Fallback Used
- No separate implementation plan exists for W0 provider ADR beyond the backlog card; classic AC/REQ basis is used.

## Boundary Micro-Check
- Owning capability slice: `map-presence`.
- Owning contour: User contour / Telegram Mini App.
- Touched layers: Memory Bank ADR and architecture documentation only.
- Shared extraction: not justified; this task defines provider adapter boundaries and fallback behavior without adding runtime shared code.

## Normative Inputs
- REQ-001: Mini App primary screen is interactive live map.
- REQ-004: map shows beams/status text, not avatars.
- REQ-005: backend-authoritative visibility and max `30` viewport characters.
- ADR-003: backend remains authoritative for geo/social exact-action rules.
