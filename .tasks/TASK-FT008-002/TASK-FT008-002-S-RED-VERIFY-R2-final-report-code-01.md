# TASK-FT008-002 Red Verification R2 Report

## SEMANTIC_VERDICT
- pass

## Scope Reviewed
- Rules/specs: `AGENTS.md`, `.memory-bank/commands/red-verify.md`, `.protocols/TASK-FT008-002/{plan,progress,verification}.md`, `.memory-bank/features/FT-008-friendship.md`, `.memory-bank/epics/EP-003-social-graph.md`, `.memory-bank/contracts/{mutation-contract,security-and-platform,data-model-contract}.md`, `.memory-bank/states/state-machines-baseline.md`.
- Prior artifacts: `.tasks/TASK-FT008-002/TASK-FT008-002-S-RED-VERIFY-final-report-code-01.md`, `.tasks/TASK-FT008-002/TASK-FT008-002-S-RED-FIX-final-report-code-01.md`.
- Code/tests: `backend/src/slices/friendship/application/friendship-handshake-service.ts`, `backend/src/slices/friendship/domain/friendship-handshake.ts`, `backend/src/slices/friendship/application/friendship-events.ts`, `tests/unit/friendship-domain.test.mjs`, `tests/integration/friendship-handshake-application.test.mjs`, `tests/integration/contracts/events/friendship-events-contract.test.mjs`.

## Findings
- No semantic failure found in R2.
- The prior failure is resolved: `hashFriendshipHandshakeRequest` now hashes stable client command intent only: `request_id`, actor/counterpart ids and exact-action evidence payload. It no longer includes mutable server-derived `existingRequest` state.
- Replay after request creation is covered and works: same actor + same `operation_id` + same client payload + populated `existingRequest` returns replay with the same request hash/current equivalent result.
- Divergent payload mismatch after request creation is covered and works: same actor + same `operation_id` + different evidence payload throws `IDEMPOTENCY_MISMATCH` before domain re-evaluation.

## Checked Risks
- Distance/window: no new break found. Domain still enforces `5 m` distance, `5 sec` counterpart window and `10 sec` request expiry.
- Location evidence: no new break found. Domain still requires `verified_location`, `clean`, `canAuthorizeExactActions === true`, valid point/accuracy and freshness <= `10 sec`; display, suspicious and stale evidence are rejected.
- Progress/state: no bypass found. Handshake still requires unlocked same-pair progress and matching eligible chat before creating or establishing a request.
- Event payload/security: no new leak found. `friendship.*` outbox drafts remain allowlisted and exclude raw coordinates, `verified_location`, location proof and distance evidence; topic authorization remains involved-character scoped.
- Cross-boundary impact: no new distance/window/location/event issue found in adjacent map-presence/outbox contract surfaces exercised by the relevant tests.

## Verification Evidence
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm run build && node --test tests/unit/friendship-domain.test.mjs tests/integration/friendship-handshake-application.test.mjs tests/integration/contracts/events/friendship-events-contract.test.mjs`: PASS, 17/17.
- `npm test`: PASS, full suite passed.

## Hidden Assumptions
- Future persistence/endpoint wiring must keep the same idempotency order: lookup by `(actor, operation_type, operation_id)` and stable client request hash before applying mutable domain state.
- Operation log storage must persist only the hash/fingerprint, not raw exact-location evidence payloads.

## How This Could Still Be Wrong
- A later endpoint/repository integration could reintroduce mutable eligibility/request state into the idempotency fingerprint outside this application helper.
- A later outbox/SSE adapter could widen `friendship.*` payload exposure beyond the current allowlist; contract tests should be kept with any event payload change.

## Counterproposal / Escalation Path
- No immediate fix required. If future persistence work changes idempotency plumbing, add an integration test that replays after loading the persisted request and asserts same-payload replay plus divergent-payload mismatch.
