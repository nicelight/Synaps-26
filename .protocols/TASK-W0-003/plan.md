---
description: Execution plan for TASK-W0-003 testing and e2e harness.
status: active
---
# TASK-W0-003 Plan

## Plan
- Add explicit npm gates for harness self-test, unit, integration and e2e layers.
- Add a lightweight Node-based layer runner without introducing new dependencies.
- Add placeholder harness tests so each layer is executable now and can be replaced by feature tests later.
- Keep existing lint/typecheck/build/test behavior and update smoke expectations.
- Run `npm run lint`, `npm run typecheck` and `npm test`.
- Update Memory Bank and task status after verification.

## Constraints
- No Playwright/Vitest dependency is added until a feature task requires browser or framework e2e execution.
- No product behavior or slice implementation is changed.
