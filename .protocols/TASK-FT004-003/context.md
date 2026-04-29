---
description: Execution context for TASK-FT004-003 Spot Map UI.
status: active
---
# TASK-FT004-003 Context

## Loaded Sources
- `AGENTS.md`
- `C:/Users/Acer/.config/opencode/skills/frontend-skill/GUIDE.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w1.md`
- `.memory-bank/features/FT-004-geo-zones-and-spots.md`
- `.memory-bank/tasks/plans/IMPL-FT-004.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `doc/EndpointMap.md`
- `backend/src/slices/geo-zones-and-spots/application/user-spot-query.ts`
- `tests/integration/geo-user-spot-query.test.mjs`
- `frontend/src/features/map/map-screen.ts`
- `tests/e2e/map/map-ui.test.mjs`

## Richer Inputs
- Task card found in `.memory-bank/tasks/backlog-w1.md` with dependencies, scope, tests and verify target.
- IMPL plan found in `.memory-bank/tasks/plans/IMPL-FT-004.md`.
- EndpointMap geo/spot user query sections found.
- No separate frontend UI contract file for FT-004 exists; fallback is FT-004 AC plus existing backend spot query DTOs and FT-002 map UI contract.

## Boundaries
- Owning slice: `geo-zones-and-spots`.
- Owning contour: User / Telegram Mini App.
- Touched layers: frontend presentation/map integration and e2e/static tests.
- Shared extraction: not justified; spot UI view-model/privacy filtering is task-local and not a repeated primitive.

## Constraints
- No backend changes.
- No admin geo UI.
- No auth/session work.
- No direct geolocation APIs.
- No map provider secrets.
- Normal map/list shows only active `social` and `trash` spots.
- Far spot details show only name and description.
- Nearby spot details may show MVP options only when injected contract says `detail_level: nearby`.
- Do not expose `display_location`, `verified_location` or exact user location evidence in spot UI state/HTML.
