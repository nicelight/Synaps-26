---
description: Red verification report for TASK-FT002-002 Viewport Character Query.
status: final
---
# TASK-FT002-002 Red Verification Report

## SEMANTIC_VERDICT
- pass

## Scope Reviewed
- Specs and contracts: `FT-002`, `REQ-004`, `REQ-005`, `REQ-006`, `REQ-024`, `doc/ARCHITECTURE.md`, EndpointMap `map-presence`, security/API/data/mutation contracts and state baseline.
- Task artifacts: `.protocols/TASK-FT002-002/{context,plan,progress,verification,handoff}.md` and `.tasks/TASK-FT002-002/*`.
- Runtime surface: `backend/src/slices/map-presence/application/viewport-character-query.ts`, `presentation/map-characters.ts`, `infrastructure/map-character-read-repository.ts`, `index.ts`.
- Tests: `tests/integration/map-presence/viewport-character-query.test.mjs`.

## Hostile Checks
- Auth bypass via pure handler: no semantic break found. The handler rejects missing `viewer`, route metadata declares `auth: "character"`, and the task explicitly excludes real auth/session wiring. Future HTTP adapter must derive `AuthorizedMapViewerContext` from server session only.
- Max `30` and ordering semantics: no break found. The query filters visible candidates, sorts by viewer glade, online, nearest to viewport center, recent active, then caps at normalized max `30`.
- `verified_location` and exact-coordinate leakage: no break found. Candidate `verifiedLocation` is ignored in DTO mapping; response includes only redacted `display_location`, `display_precision_meters`, beam and status preview.
- Redaction: no under-redaction found for current contract. Precision is clamped to at least `50 m` and not better than accepted display accuracy. No over-redaction that would defeat map marker rendering was evident.
- Invisibility/block hooks: no break found. Invisible candidates require explicit elevated viewer capability; both block directions are filtered even for elevated viewers.
- Client authority: no break found in current scope. Viewport and repository candidates are backend-side inputs, and the implementation rechecks bbox containment before DTO output.
- Status/avatar/private profile leakage: no break found. DTO exposes no avatar, account data, private profile, report/moderation state or location proof inputs.
- Persistence/API contract drift: no break found. No persistence or mutation behavior was added; route shape matches `/api/v1/map/characters` GET and `operation_id` is not required.
- Scope creep: no moderation, SSE, UI, auth/session, mutation or notification behavior was implemented.

## Residual Risks / Hidden Assumptions
- `AuthorizedMapViewerContext` is a trusted server-side object. A future HTTP adapter must never accept `viewerCharacterId` or `canViewInvisibleCharacters` from client query/body.
- `isInViewerGlade`, invisibility and block flags are explicit backend hooks. Future repository wiring must compute them from authoritative server state, not client-provided map data.
- The FT-002 edge note about dense viewport UX/zoom narrowing is not materially implemented beyond max-30 capping. This matches the narrow task card, but future map UI/API work should decide whether to expose `has_more`, density metadata or `MAP_VIEWPORT_TOO_DENSE`.

## Verification Evidence
- `npm test`: PASS.

## Conclusion
- Current implementation is narrow, privacy-preserving and consistent with the task scope and FT-002 contracts.
- No runtime code changes were required.
