---
description: Execution context for TASK-W0-002 Database Migration Foundation.
status: active
---
# TASK-W0-002 Context

## Task
- TASK-ID: TASK-W0-002
- Scope: database migration foundation only.
- Touched areas: `backend/src/db/**`, `backend/src/platform/config/**`, `tests/db/**`, Memory Bank docs required by task.

## Richer Inputs
- No task-card richer fields (`Source Artifacts`, `Normative Inputs`, `Constraints`, `Invariants`, `Verification Targets`) were found.
- Fallback used: backlog task card + feature/REQ references + architecture/contracts/testing docs.

## Loaded Specs
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/tasks/backlog.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/invariants.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`

## Architecture Micro-Check
- Owning capability: platform database/bootstrap primitives.
- Owning contour: platform/internal persistence foundation, supporting all slices.
- Touched layers: `backend/src/db` infrastructure and `backend/src/platform/config` runtime configuration.
- Shared justification: `doc/ARCHITECTURE.md` explicitly allows database/bootstrap primitives in shared/platform code. No product business rules are introduced.

## Environment Notes
- Real PostgreSQL/PostGIS verification requires `DATABASE_URL` and reachable database.
- Offline tests must remain deterministic and must not fake a DB success.
