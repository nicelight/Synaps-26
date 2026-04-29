---
description: Execution context for TASK-FT016-001.
status: final
---
# TASK-FT016-001 Context

## Loaded Inputs
- `AGENTS.md`: specs-first, architecture micro-check and Docs First rules.
- `.memory-bank/commands/execute.md`: task protocol, gates and MB-SYNC requirements.
- `.memory-bank/spec-index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`: REQ-022, REQ-023 and REQ-027 basis.
- `doc/ARCHITECTURE.md`: `realtime-sse` platform technical capability and Realtime/Internal Event contours.
- `.memory-bank/features/FT-016-realtime-sse.md`: SSE auth, cursor reconnect/resync, no Redis/brokers and allowlisted events.
- `.memory-bank/tasks/backlog.md`, `.memory-bank/tasks/backlog-w3.md`, `.memory-bank/tasks/plans/IMPL-FT-016.md`: task card and implementation scope.
- `.memory-bank/contracts/security-and-platform.md`: EventPayloadSpec rows, forbidden fields, topic authorization and cursor replay authorization rules.
- `.memory-bank/contracts/api-contract.md`, `.memory-bank/contracts/mutation-contract.md`, `.memory-bank/contracts/data-model-contract.md`: error envelope, outbox and sensitive-field boundary rules.
- `doc/EndpointMap.md` section 15: `/realtime/sse`, `/realtime/map-viewport`, event groups and `SSE_AUTH_REQUIRED`/`SSE_CURSOR_EXPIRED` errors.
- `.tasks/TASK-W0-010/*`: HTTP-only cookie session implementation and verification reports.

## Scope Decision
- Owning capability: `realtime-sse` platform technical capability.
- Owning contour: Realtime contour.
- Touched layers: platform presentation/transport primitives, frontend platform URL helper and tests.
- Shared extraction: justified only as platform realtime primitive; no product/business rule was added to `shared` or to realtime.

## Fallback
- Richer task-card fields beyond the W3 card are not present. Used classic basis: FT-016 feature doc, IMPL-FT-016, security/platform contract and EndpointMap realtime section.
