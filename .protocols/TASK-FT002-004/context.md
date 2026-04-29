---
description: Execution context for TASK-FT002-004 Map Presence Realtime Readiness.
status: active
---
# TASK-FT002-004 Context

## Loaded Rules
- `AGENTS.md`: specs-first, Docs First, micro-check before non-trivial edit, no commits without request.
- `.memory-bank/commands/execute.md`: plan -> build -> gates -> verify -> MB-SYNC; reports under `.tasks/TASK-FT002-004/`.

## Loaded Specs
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/epics/EP-001-foundation-map-presence.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/tasks/plans/IMPL-FT-002.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w1.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`
- `doc/EndpointMap.md` map and realtime sections
- `.memory-bank/adrs/ADR-002-http-sse-outbox.md`

## Richer Inputs Found
- Backlog card names Source through `Docs`, touched files and tests.
- Existing `EventPayloadSpec` row for `map.marker_updated` is normative and sufficient.
- Mutation contract maps map-presence to `map.*` and requires event payload allowlist tests.

## Boundary Micro-Check
- Owning capability slice: `map-presence`.
- Owning contour: `Realtime` plus `Internal Event` readiness; SSE transport remains platform-owned and out of scope.
- Touched layers: `backend/src/slices/map-presence/application` and platform `outbox` contract helper.
- Shared/platform justification: `outbox` helper validates technical event payload contracts across slices; map business decisions and marker DTO construction stay in `map-presence`.

## Out Of Scope
- SSE transport (`FT-016`).
- Frontend realtime.
- Viewport subscription runtime.
- Broad outbox worker.
