---
description: Execution context for TASK-FT016-002.
status: active
---
# TASK-FT016-002 Context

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
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w3.md`
- `.memory-bank/tasks/plans/IMPL-FT-016.md`
- `.tasks/TASK-FT016-001/TASK-FT016-001-S-IMPL-final-report-code-01.md`
- `.tasks/TASK-FT016-001/TASK-FT016-001-S-RED-VERIFY-final-report-code-01.md`

## Rationale
- Richer task-card fields found in W3 backlog: constraints, tests and verify target.
- Fallback used: FT-016 feature spec plus security/platform contracts and TASK-FT016-001 reports for exact continuation semantics.

## Boundary Micro-Check
- Owning capability: `realtime-sse` platform capability.
- Owning contour: Realtime contour.
- Touched layers: platform realtime transport/application primitives; map-presence application topic contract adapter where required.
- Shared extraction: not justified; existing platform boundaries and map-presence contract are sufficient.

## Invariants
- HTTP-only cookie session remains the working auth default.
- Topic authorization is deny-by-default and rechecked at delivery time.
- Realtime does not own product business rules or visibility policy.
- No Redis, external broker or queue is introduced.
- Event payloads use existing allowlists and global forbidden-field checks.
