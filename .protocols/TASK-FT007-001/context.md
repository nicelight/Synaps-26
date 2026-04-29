---
description: Execution context for TASK-FT007-001 District Chat Domain.
status: active
---
# TASK-FT007-001 Context

## Loaded Rules And Sources
- `AGENTS.md`: specs-first, Docs First, UTF-8, no commit, no destructive git operations.
- `.memory-bank/commands/execute.md`: protocol files, backlog state transitions, gates, verify evidence.
- `.memory-bank/tasks/backlog.md`: router entry for `TASK-FT007-001`.
- `.memory-bank/tasks/backlog-w2.md`: task card with scope and acceptance tests.
- `.memory-bank/spec-index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`: REQ-011 / FT-007 traceability.
- `doc/ARCHITECTURE.md`: modular layered monolith boundaries and `district-chat` slice ownership.
- `.memory-bank/features/FT-007-district-chat.md`: every district has persistent `районка`; write access is later task.
- `.memory-bank/tasks/plans/IMPL-FT-007.md`: implementation plan.
- `.memory-bank/features/FT-004-geo-zones-and-spots.md`, `.memory-bank/tasks/plans/IMPL-FT-004.md`: GeoZone district/spot ownership and constraints.
- `.memory-bank/contracts/data-model-contract.md`: DistrictChat ownership and cross-slice read boundary.
- `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/api-contract.md`: no endpoints/events in this task; privacy and error constraints noted for later tasks.
- `.memory-bank/testing/index.md`, `.memory-bank/testing/feature-gates.md`: quality gates and FT-007 persistence/history basis.
- `.tasks/TASK-FT007-001/TASK-FT007-001-S-RED-VERIFY-final-report-code-01.md`: semantic-fail requiring DB rejection for disabled direct district chat inserts and honest geo-owned schema coupling metadata.

## Richer Inputs Found
- Source Artifacts: `.memory-bank/features/FT-007-district-chat.md`, `.memory-bank/contracts/data-model-contract.md`, `.memory-bank/testing/feature-gates.md`.
- Constraints: do not implement write access endpoint, UI, auth/session or realtime.
- Invariants: `DistrictChat` belongs to `district-chat`; it may read `GeoZone`/`District` identity but must not mutate geo-zone state.
- Red-fix invariant: direct `district_chats` insert/update must require an active district GeoZone at creation/retarget time; disabling a district later preserves existing chat history.
- Verification Targets: every active district has a persistent district chat; tied to district GeoZone only, not spots.

## Micro-Check
- Owning capability slice: `district-chat`.
- Owning contour: User.
- Touched layers: `domain`, `infrastructure` and DB migrations/tests.
- Shared extraction: not justified; rules are local to District Chat, while GeoZone data remains read-only boundary input.
- Cross-slice schema coupling: `0005_district_chat` adds a referential constraint to geo-owned `districts`, so migration ownership must explicitly include `geo-zones-and-spots` while avoiding geo business-state mutation.

## Scope Exclusions
- No `POST /districts/{district_id}/chat/messages` write access endpoint.
- No presentation route, UI, auth/session integration, outbox/SSE or realtime behavior.
