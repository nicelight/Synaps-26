---
description: Execution plan for TASK-W0-008.
status: active
---
# TASK-W0-008 Plan

## Objective
Define the MVP event payload allowlist, forbidden fields, topic authorization rules and contract checklist so event-producing tasks can name an `EventPayloadSpec` before execution.

## Steps
1. Move backlog status from `ready` to `in_progress` and create protocol/task evidence folders.
2. Update `.memory-bank/contracts/security-and-platform.md` with the initial event groups, per-event specs, forbidden fields, topic authorization and checklist.
3. Update `.memory-bank/contracts/mutation-contract.md` so every event-emitting mutation references an `EventPayloadSpec` before implementation.
4. Update `.memory-bank/testing/feature-gates.md` with contract checklist requirements for event-producing tasks and FT-016.
5. Update `.memory-bank/spec-backlog.md`, `.memory-bank/changelog.md` and `.protocols/AUTONOMOUS-RUN/status.md`.
6. Write `.tasks/TASK-W0-008/` reports and protocol verification/handoff.
7. Run `npm run lint`, `npm run typecheck`, `npm test`.
8. If verification passes, move backlog status `in_progress -> done`; otherwise mark failure and document blockers.

## Richer Inputs And Fallback
- Richer inputs found in the backlog card: touched files, tests, verification target and docs target.
- User-provided normative source list extends the backlog card.
- Fallback used only for absent separate task report/template: minimal protocol files created manually.

## Non-Goals
- No backend/frontend/runtime code.
- No exact JSON schema for every DTO beyond event allowlist contract readiness.
- No implementation of SSE, outbox polling, topic storage or contract test code.
