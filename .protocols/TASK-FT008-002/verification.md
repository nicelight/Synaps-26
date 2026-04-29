# TASK-FT008-002 Verification

Status: PASS

## Gates
- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm test`: PASS

## Evidence
- Unit tests include same-chat progress lock, `5 m` handshake distance, `10 sec` freshness, `5 sec` counterpart window, `10 sec` expiry and display/non-clean evidence denial.
- Integration tests include actor-scoped idempotent confirm replay, mismatch rejection and safe established outbox draft.
- Event contract tests include `friendship.*` allowlist checks and involved-character topic authorization.

## Verdict
- PASS. Acceptance criteria for scoped backend domain/application/tests are verified. Red-verification is intentionally not run in this task session.

## Red Verification
- SEMANTIC_VERDICT: semantic-fail
- Report: `.tasks/TASK-FT008-002/TASK-FT008-002-S-RED-VERIFY-final-report-code-01.md`
- Reason: `confirmFriendshipHandshakeCommand` hashes mutable server-derived `existingRequestId`, so a same `operation_id` retry after the created request is loaded can fail with `IDEMPOTENCY_MISMATCH` instead of idempotent replay/equivalent current state.

## Red Verification Fix
- Status: resolved pending fresh red-verification rerun.
- Change: `confirmFriendshipHandshakeCommand` request hash now represents stable client command intent and excludes mutable `existingRequest` state.
- Regression evidence: integration tests cover same actor + same `operation_id` + same client payload replay after request creation, and same actor + same `operation_id` + different client payload mismatch after request creation.

## Red Verification R2
- SEMANTIC_VERDICT: pass
- Report: `.tasks/TASK-FT008-002/TASK-FT008-002-S-RED-VERIFY-R2-final-report-code-01.md`
- Reason: idempotency hash excludes mutable `existingRequest` state; replay after request creation and divergent payload mismatch are verified; no new distance/window/location/event issues found.
- Evidence: `npm run lint`, `npm run typecheck`, targeted friendship build/tests, and full `npm test` passed.
