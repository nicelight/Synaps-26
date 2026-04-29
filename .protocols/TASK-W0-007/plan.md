---
description: Execution plan for TASK-W0-007 Telegram notification matrix spec.
status: active
---
# TASK-W0-007 Plan

## Constraints
- Implement only `TASK-W0-007`.
- Docs/spec task; do not change runtime code.
- Keep MVP categories minimal and privacy-safe: service/moderation and critical social only unless existing specs approve more.
- Do not commit.

## Steps
1. Move backlog status `ready -> in_progress`.
2. Add protocol context/plan/progress/verification/handoff and task evidence reports.
3. Update FT-015 acceptance criteria with a concrete MVP notification matrix.
4. Update security/platform contract with notification payload, privacy, rate limit and opt-out rules.
5. Update FT-015 decision log, spec backlog, changelog and autonomous run status.
6. Run `npm run lint`, `npm run typecheck`, `npm test`.
7. If verification passes, move backlog status `in_progress -> done`; otherwise mark failed and record blockers.

## Verification Basis
- Task-card tests: matrix review for trigger, recipient, payload, rate limit and opt-out behavior.
- Task-card verify: only approved notification categories are implementation-ready.
- Feature gate: FT-015 webhook secret validation remains implementation gate; matrix tests can be written from this spec.
