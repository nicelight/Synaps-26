# Frontend Shell Fix Report

Date: 2026-04-29

## Scope
- Closed the obvious finding that `frontend` and `frontend-admin` had only render functions/adapters and no deployable browser shell.
- Kept implementation dependency-free: no bundler, no UI framework, no new package dependency.
- Owning contours: Telegram Mini App user contour and Web Admin admin contour.
- Touched layer: frontend presentation/browser bootstrap only.

## Changes
- Added `frontend/index.html` static entrypoint loading `../dist/frontend/src/index.js` after `npm run build`.
- Added `frontend-admin/index.html` static entrypoint loading `../dist/frontend-admin/src/index.js` after `npm run build`.
- Added `renderMiniAppBrowserShell` and `mountMiniAppBrowserShell` to `frontend/src/index.ts`.
- Added `renderAdminBrowserShell` and `mountAdminBrowserShell` to `frontend-admin/src/index.ts`.
- Both browser bootstraps auto-mount once into `#app` when loaded in a browser and do nothing in Node test imports.
- Both mount functions clear `root.innerHTML` before assigning rendered shell HTML, preventing append/double-render artifacts.
- Mini App shell uses existing map renderer/CSS with safe demo markers, spot and selected spot details.
- Admin shell uses existing geo grouped-list, geo action, character action and chat-search summary adapters.
- Added `tests/e2e/frontend-shell.test.mjs` for exported mount functions and replace-not-append behavior.
- Updated Memory Bank changelog and implementation baseline.

## Local Static Usage
- Run `npm run build`.
- Serve the repository root with any static file server, then open `frontend/index.html` or `frontend-admin/index.html`.
- The HTML files intentionally reference compiled ES modules under `dist/`; no bundler/dev server was introduced.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `node --test tests/e2e/frontend-shell.test.mjs`: PASS.
- `npm run test:e2e`: PASS, 57 tests.
- `npm test`: FAIL due to pre-existing integration drift before e2e layer: `tests/integration/status-selection-application.test.mjs` expects route metadata without `operationId`, actual metadata includes `operationId: false` for `/api/v1/status-topics`.

## Residual Gaps
- Shells are static/local deployable entrypoints over compiled ES modules, not production packaging with cache-busting, asset pipeline or CI deploy recipe.
- Mini App still uses demo state and existing HTML map renderer; it is not wired to backend auth/map/status APIs or real MapLibre rendering.
- Admin shell is a minimal operations dashboard over existing adapters, not a full admin router/session/RBAC runtime.
- Full `npm test` remains blocked by unrelated status route metadata assertion drift.
