# Backend HTTP Bootstrap Report

Date: 2026-04-29

## Scope

- Closed finding from `bug_findings.md`: no backend HTTP server startup.
- Owning capability: platform HTTP/runtime bootstrap.
- Contour: Backend API.
- Layers touched: platform presentation/runtime wiring and smoke tests.
- Shared extraction: justified only for HTTP routing/error envelope/bootstrap primitives, allowed by `doc/ARCHITECTURE.md` shared boundaries.

## Changed Files

- `backend/src/platform/http/server.ts`: minimal Node HTTP server, health/readiness, JSON body parsing, safe error envelope, explicit route dispatch to existing presentation handlers where straightforward, 404 fallback, `PORT` env parsing.
- `backend/src/platform/http/node-shims.d.ts`: minimal local Node type declarations needed because the repo has no `@types/node` dependency.
- `backend/src/start.ts`: runtime entrypoint for starting the backend server.
- `package.json`: added `start` and `start:backend` scripts.
- `tests/smoke.test.mjs`: added real HTTP smoke coverage for `/health` and routed `/api/v1/status-topics`.
- `backend/src/slices/status-selection/presentation/status-topics.ts`: kept route metadata aligned with current integration contract (`operationId: false`).

## Verification

- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Notes

- The bootstrap intentionally avoids a framework and adds no runtime dependencies.
- Protected handlers are wired only where existing presentation handlers can safely run with current in-memory or empty adapters. Without durable account/session/RBAC/repository wiring, those endpoints correctly fail closed with auth/error envelopes instead of pretending to be production-ready.
- `POST /api/v1/auth/telegram` requires `TELEGRAM_BOT_TOKEN`; without it, the route returns `503 TELEGRAM_AUTH_NOT_CONFIGURED`.
- `POST /api/v1/telegram/webhook` uses `TELEGRAM_WEBHOOK_SECRET` through existing config parsing and fails closed when missing.

## Residual Gaps

- No durable session store, account resolver, RBAC resolver, DB repositories, CORS/cookie-domain deployment config, structured logging, metrics, or graceful shutdown lifecycle yet.
- Admin/moderation/map/geo/district routes are dispatchable but mostly use empty adapters and session-derived user roles; production behavior still needs durable dependency wiring.
- Smoke tests prove server startup and one routed read handler, not full end-to-end auth or database-backed API behavior.
