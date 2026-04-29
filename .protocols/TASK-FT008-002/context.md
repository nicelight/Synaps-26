# TASK-FT008-002 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/epics/EP-003-social-graph.md`
- `.memory-bank/features/FT-008-friendship.md`
- `.memory-bank/tasks/plans/IMPL-FT-008.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w2.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/tasks/plans/IMPL-FT-002.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`

## Rationale Inputs
- Rich task-card fields found in `.memory-bank/tasks/backlog-w2.md` for `TASK-FT008-002`.
- Normative inputs: FT-008, REQ-013, REQ-021, mutation/idempotency contract, security EventPayloadSpec row `friendship.*`, state machine baseline.
- Fallback not needed beyond linked feature/plan/contract docs.

## Scope Boundary
- Owning slice: `friendship`.
- Owning contour: User contour / Telegram Mini App domain backend.
- Touched layers: `domain`, `application`, tests. No presentation endpoint, persistence endpoint, auth session or UI implementation.
- Shared extraction: not justified. Exact-action location evidence is accepted as explicit application input from FT-002 contracts; friendship owns only handshake policy and state transitions.

## Acceptance Basis
- `5 m` handshake distance.
- `10 sec` exact-action evidence freshness.
- Request/confirm timing windows from task card: first confirmation opens a `5 sec` counterpart window; request expires after `10 sec`.
- Idempotent confirm with `operation_id`.
- Friendship is not established unless both progress and both confirmation conditions pass.
- Outbox payloads use `friendship.*` allowlist and exclude exact coordinates, raw verified location proof inputs and distance evidence.
