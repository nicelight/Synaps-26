---
description: Execution context for TASK-FT004-002 User Spot Queries.
status: active
---
# TASK-FT004-002 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w1.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/epics/EP-001-foundation-map-presence.md`
- `.memory-bank/features/FT-004-geo-zones-and-spots.md`
- `.memory-bank/tasks/plans/IMPL-FT-004.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/security-and-platform.md`
- `doc/EndpointMap.md` geo sections

## Richer Inputs
- Source Artifacts: FT-004 feature, IMPL-FT-004, data/security/API contracts, EndpointMap geo user queries.
- Constraints: implement only `TASK-FT004-002`, backend geo user spot queries, no admin commands/UI, no map UI.
- Invariants: normal users see only active `social` and `trash`; non-MVP spot types hidden; far spot details are name/description only; nearby details show MVP options; exact/near eligibility uses backend verified location, not display location.
- Verification Targets: active social/trash visibility, distance-dependent spot details, common error envelope, auth viewer required.

## Scope Boundary
- Owning slice: `geo-zones-and-spots`.
- Owning contour: User contour.
- Touched layers: `application`, `presentation`, `infrastructure`, exports/tests/docs.
- Shared extraction: not justified; local query policy plus existing map-presence distance/location types are sufficient for this task.

## Fallback
- Rich task card fields exist in backlog-w1 plus feature/implementation plan; no fallback beyond classic AC/REQ basis needed.
