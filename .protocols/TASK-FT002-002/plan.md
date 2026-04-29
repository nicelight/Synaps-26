---
description: Execution plan for TASK-FT002-002 Viewport Character Query.
status: active
---
# TASK-FT002-002 Plan

## Scope
- Implement pure backend viewport character query contract for `/api/v1/map/characters` without wiring real HTTP/auth/session.
- Require explicit `AuthorizedMapViewerContext` from caller.
- Keep visibility/order/redaction backend-authoritative.

## Steps
1. Add application query contract for viewport validation, max 30 cap, visibility/block hooks, ordering and safe marker DTOs.
2. Add presentation route metadata and pure request handler requiring authorized viewer context.
3. Add minimal infrastructure adapter interface/helper for repository-backed reads.
4. Add integration tests for limit, ordering, invisibility/block hooks, redacted display location and absence of `verified_location`.
5. Update Memory Bank/backlog/changelog and task reports after gates pass.

## Constraints
- No UI, SSE, auth/session or mutation.
- Do not create unauthenticated public endpoint.
- Response includes beams/status previews only, redacted display location and never `verified_location`.
- Invisibility and blocked visibility are explicit inputs/contracts only; do not implement moderation slice.
