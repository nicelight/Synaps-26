# TASK-FT004-001 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w1.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/features/FT-004-geo-zones-and-spots.md`
- `.memory-bank/tasks/plans/IMPL-FT-004.md`
- `.memory-bank/architecture/slice-boundaries.md`
- `.memory-bank/architecture/codebase-baseline.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`
- `.memory-bank/states/state-machines-baseline.md`
- `doc/EndpointMap.md`

## Richer Inputs
- Source Artifacts: FT-004 feature doc, slice boundaries, data model contract.
- Constraints: implement only `backend/src/slices/geo-zones-and-spots/domain`, DB migrations and tests.
- Invariants: districts/spots use `GeoZone`; district geometry is polygon/multipolygon; MVP spot geometry is circle; spot short code is 3 English letters plus optional digit; disabled zones do not participate in normal user flows; admin commands reuse validation later.
- Verification Targets: invalid geometry and disabled state misuse rejected; polygon/multipolygon district validation, circle spot validation, short code validation; quality gates `npm run lint`, `npm run typecheck`, `npm test`, `npm run db:verify` if migration changes.

## Micro-Check
- Owning slice: `geo-zones-and-spots`.
- Owning contour: User/Admin support; this task only creates reusable geo-domain validation for later admin orchestration.
- Touched layers: `domain`, DB migrations, tests.
- Shared extraction: not justified. GeoZone, District and Spot rules are slice-owned business invariants, not generic platform geo primitives.

## Scope Guard
- No user spot query endpoint.
- No admin UI/commands.
- No map UI.
- No `admin-geo-and-roles` orchestration.
