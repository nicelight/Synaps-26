---
description: Implementation plan for TASK-FT013-003.
status: final
---
# TASK-FT013-003 Plan

## Richer Inputs
- Found task card in `.memory-bank/tasks/backlog-w3.md` with source artifacts, dependencies, touched files, tests and verification target.
- Used FT-013/FT-004 plus security/API/mutation/data contracts as normative inputs.

## Steps
1. Preserve existing admin role/character command behavior and prior red-fix disable semantics.
2. Add missing city route handling and grouped admin geo locations read contract.
3. Add minimal Web Admin geo adapter for grouped list rows and map action labels.
4. Extend admin tests for create/update/disable city/district/spot, validation reuse, idempotency, audit/outbox safety and grouped list behavior.
5. Update backlog, changelog, codebase baseline, protocol and task report.
6. Run required gates.

## Non-Goals
- No DB migration or persistence repository.
- No broad `/admin/chat-search`.
- No public SSE/frontend exposure of admin-only fields.
