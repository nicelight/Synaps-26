---
description: Execution context for TASK-FT002-003 MapLibre Map UI.
status: active
---
# TASK-FT002-003 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/epics/EP-001-foundation-map-presence.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w1.md`
- `.memory-bank/tasks/plans/IMPL-FT-002.md`
- `.memory-bank/adrs/ADR-005-map-provider.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/architecture/slice-boundaries.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/feature-gates.md`
- `doc/ARCHITECTURE.md`
- `doc/EndpointMap.md`
- `frontend/src/index.ts`
- `package.json`
- `tsconfig.json`
- `tests/harness/layers.mjs`

## Scope Classification
- Owning slice: `map-presence`.
- Owning contour: User contour, Telegram Mini App.
- Touched layers: frontend presentation for map UI and thin frontend platform map adapter for provider/style config.
- Shared/platform justification: `frontend/src/platform/map/**` is limited to MapLibre/provider runtime boundary allowed by `doc/ARCHITECTURE.md`; feature-specific UI remains in `frontend/src/features/map/**`.

## Richer Inputs
- Task card fields found: Source task card, dependencies, touched files, tests, verify, docs.
- Normative inputs found: FT-002, IMPL-FT-002, ADR-005, security/platform contract, EndpointMap map sections, architecture.
- Fallback: no richer per-task standalone card beyond backlog-w1; using feature, implementation plan and contracts.

## Constraints
- Implement only `TASK-FT002-003`.
- Do not implement backend auth/session, map provider secrets, SSE or unrelated UI flows.
- Do not expose raw `verified_location`.
- MapLibre must use project-owned style/provider config contract and degrade to map-unavailable state.
