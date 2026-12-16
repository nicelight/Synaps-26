# Endpoint Contract Report

Date: 2026-04-29

## Scope
- Reconciled documentation/metadata-safe API contract findings from `bug_findings.md` and `.tasks/PROJECT-REVIEW/review-05-api-contracts.md`.
- Did not implement large missing endpoints or new runtime HTTP surfaces.

## Changes
- `doc/EndpointMap.md`: documented existing/foundation route surfaces for `POST /auth/logout`, `POST /admin/geo/cities/{city_id}/disable`, `POST /admin/reports/{report_id}/context-grants` and frontend/foundation `POST /families/{family_id}/invites/{invite_id}/reject`.
- `doc/EndpointMap.md`: added an implementation note that the map is a target MVP contract and rows without exported backend route metadata are planned/foundation rather than currently wired HTTP runtime.
- `.memory-bank/contracts/api-contract.md` and `.memory-bank/architecture/codebase-baseline.md`: recorded the same route-metadata governance rule.
- `.memory-bank/changelog.md`: recorded the Memory Bank sync entry.
- `backend/src/platform/realtime-sse/index.ts` and `backend/src/slices/status-selection/presentation/status-topics.ts`: added explicit `operationId: false` metadata for no-operation-id routes.
- `tests/integration/api-route-metadata-contract.test.mjs`: added lightweight coverage that recursively enumerates exported backend route metadata and asserts every implemented/foundation route is mentioned in `EndpointMap`.
- `tests/integration/status-selection-application.test.mjs`: updated expected route metadata for the explicit no-operation-id flag.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- Focused check also passed: `npm run build && node --test tests/integration/status-selection-application.test.mjs tests/integration/api-route-metadata-contract.test.mjs`.

## Notes
- During verification, concurrent/unrelated worktree changes introduced audit/http/frontend files and initially caused TypeScript/test failures outside the endpoint-contract scope. The final workspace verifies green after small type compatibility in the audit export/helper path and the route metadata expectation update.
- The route metadata test is intentionally lightweight and practical: it checks exported route metadata presence in `EndpointMap`, not full OpenAPI/DTO/schema equivalence.

## Residual Gaps
- `EndpointMap` still intentionally lists many planned/foundation endpoints without implemented backend presentation handlers.
- DTO shape drift noted in review-05, such as district message response shape and SSE envelope details, remains open.
- Success status-code policy is still not fully formalized across all EndpointMap rows.
- Full HTTP server/runtime availability and production wiring remain broader project gaps, not addressed here.
