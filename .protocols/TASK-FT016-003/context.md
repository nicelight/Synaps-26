---
description: Execution context for TASK-FT016-003.
status: active
---
# TASK-FT016-003 Context

## Loaded Inputs
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/epics/EP-005-operations-realtime-extensions.md`
- `.memory-bank/features/FT-016-realtime-sse.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w3.md`
- `.memory-bank/tasks/plans/IMPL-FT-016.md`
- `.tasks/TASK-FT016-001/*final-report*.md`
- `.tasks/TASK-FT016-002/*final-report*.md`
- Existing realtime/outbox/frontend helpers and tests under `backend/src/platform/**`, `frontend/src/platform/realtime/**`, `tests/realtime/**` and event-contract tests.

## Rationale
- Richer task-card fields found in W3 backlog: touched files, tests and verify target.
- Fallback used: FT-016 feature spec plus security/platform outbox/SSE contract and TASK-FT016-001/002 reports for continuation semantics.

## Boundary Micro-Check
- Owning capability: `realtime-sse` platform capability.
- Owning contour: Realtime contour.
- Touched layers: platform outbox and platform realtime SSE/application primitives; tests under integration contract/realtime boundary.
- Shared extraction: not justified; the work extends existing platform outbox/realtime boundaries and does not add business rules.

## Invariants
- HTTP-only cookie session remains the auth default; no token fallback.
- Topic authorization remains deny-by-default and delivery-time.
- Server-issued owner-bound map viewport subscriptions are preserved.
- Event payloads require per-event allowlists and recursive forbidden-field checks.
- Realtime transports already-approved events and does not own domain business rules.
- Redis, external queues and brokers remain out of scope.
