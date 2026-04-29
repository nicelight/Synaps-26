---
description: Zonal report for frontend and admin frontend during /map-codebase.
status: active
---
# Frontend Report

## Evidence
- `frontend/src/index.ts` exports `miniAppShell` with contour `telegram-mini-app`, primary screen `map`, and source `REQ-001`.
- `frontend-admin/src/index.ts` exports `adminAppShell` with contour `web-admin`, primary use `operations-and-geo-admin`, and source `doc/ARCHITECTURE.md`.
- Smoke tests import compiled frontend and admin modules from `dist/`.

## Facts
- Mini App and Web Admin source roots exist as minimal TypeScript shell metadata only.
- No UI framework, routing, rendering, CSS, API client or browser e2e implementation is present in the inspected files.

## Needs Verification
- Final frontend stack is not evident from code; current files are placeholders for future implementation tasks.
