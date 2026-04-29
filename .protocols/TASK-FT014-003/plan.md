---
description: Execution plan for TASK-FT014-003 Mini-Game UI Trust Warnings.
status: active
---
# TASK-FT014-003 Plan

## Steps
1. Create `.protocols/TASK-FT014-003/` and `.tasks/TASK-FT014-003/` artifacts.
2. Move backlog status `ready -> in_progress` before implementation.
3. Add feature-local mini-game UI state/render/client module under `frontend/src/features/mini-games/**` and export it from frontend index.
4. Add e2e/static tests under `tests/e2e/mini-games/**` for restricted trust warnings, non-blocking participation and mobile-safe layout.
5. Run `npm run lint`, `npm run typecheck`, `npm test`.
6. On PASS, update reports, changelog/codebase navigation as needed, and move backlog `in_progress -> done` with router counts.

## Acceptance Basis
- REQ-019.
- FT-014 acceptance: `trust_level = restricted` shows warning but does not block MVP participation.
- TASK-FT014-003 verify: warning appears but MVP participation is allowed.

## Frontend Runtime Thesis
- Static-first HTML string renderer and pure view-model builders; no new dependencies.
- CSS uses safe-area, `100svh`, simple layout and no heavy blur/canvas/WebGL.
- Motion is not required; trust warning is a calm inline status banner.
