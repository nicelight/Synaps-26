---
description: Execution plan for TASK-FT003-001 Status Topics And Presets.
status: active
---
# TASK-FT003-001 Plan

## Plan
1. Inspect existing slice, migration and test patterns.
2. Add local `status-selection` domain model for MVP topics/presets and inactive preset rejection.
3. Add application query/selection helpers and optional infrastructure seed SQL/data export consistent with existing code style.
4. Export status-selection from backend index.
5. Add unit/integration tests for MVP topics, seed contract and inactive preset rejection.
6. Update Memory Bank/backlog/protocol/report artifacts.
7. Run `npm run lint`, `npm run typecheck`, `npm test`.

## Acceptance Basis
- `REQ-008`: status preset topic groups exist and custom status gate remains future-scoped.
- `FT-003` AC: topics include `школа`, `студенты`, `тусовочка`, `увлечения`, `взаимопомощь`, `философия`; inactive preset cannot be selected.
- Task card: `/api/v1/status-topics` returns MVP topics; tests cover topic/preset seed and inactive preset rejection.

## Risks
- Endpoint runtime may not exist in baseline. If so, implement a presentation response contract/helper rather than introducing a broad HTTP framework.
- Mutation endpoint is explicitly out of scope; inactive preset rejection will be a domain/application function used by later mutation task.
