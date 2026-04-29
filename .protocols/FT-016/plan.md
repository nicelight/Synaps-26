---
description: Protocol plan for FT-016 decomposition.
status: active
---
# FT-016 Plan

## Scope
- Feature: Realtime SSE.
- Epic: EP-005.
- Owning capability: `realtime-sse` platform/integration.
- Contour: Realtime.
- Layers: platform presentation/application/infrastructure.

## Decomposition
- Prerequisites: `TASK-W0-001`, `TASK-W0-002`, `TASK-W0-008`.
- Implementation tasks: `TASK-FT016-001`, `TASK-FT016-002`, `TASK-FT016-003`.

## Gate
- `realtime-sse` transports authorized state changes and must not own domain business rules.
- Event-producing tasks without per-event payload allowlists are not ready.
