# Deploy/CI Production Readiness Report

## Scope

- Finding closed at foundation level: no Docker/deploy/CI pipeline.
- Owning capability: platform/runtime readiness.
- Contour: deploy/CI operational contour.
- Touched layers: infrastructure/developer-ops docs and one minimal district-chat DTO type drift fix needed to unblock `typecheck`.
- Shared extraction: not justified; no new shared runtime abstraction was added.

## Changes

- Added `Dockerfile` with a multi-stage Node 20 build, runtime healthcheck and `postgresql-client` for migration smoke commands.
- Added `docker-compose.yml` for `app` + `postgis/postgis:16-3.4` with local-only placeholder environment values.
- Added `.dockerignore` excluding dependencies, build output, local env files and operational artifacts.
- Added `.github/workflows/ci.yml` running `npm ci`, `npm run lint`, `npm run typecheck` and `npm test`.
- Added `doc/DEPLOYMENT.md` with local Docker smoke steps, config notes and residual production work.
- Updated `bug_findings.md` item 20 to closed at foundation-fix level.
- Updated `.memory-bank/index.md` and `.memory-bank/changelog.md` navigation/history.
- Fixed existing district-chat type drift so `npm run typecheck` can pass under CI.

## Verification

- PASS: `npm run lint`
- PASS: `npm run typecheck`
- BLOCKED: `docker compose config` could not run because Docker CLI is not installed in this environment.

## Residuals

- Compose is a minimal deploy recipe, not a hardened production platform.
- Real staging/prod secrets must be injected by environment management; placeholders in compose are local-only.
- Frontend hosting/WebView smoke checks remain separate follow-up work.
- Durable replacements for remaining in-memory runtime stores are still required before multi-instance production use.
