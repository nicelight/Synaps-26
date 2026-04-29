# TASK-FT008-002 Red Verification Report

## SEMANTIC_VERDICT
- semantic-fail

## Scope Reviewed
- Specs/protocols: `AGENTS.md`, `.memory-bank/commands/red-verify.md`, `.protocols/TASK-FT008-002/{context,plan,progress,verification,handoff}.md`, FT-008/FT-002 specs, requirements, architecture, security/platform, mutation and data-model contracts, state baseline, task reports.
- Code/tests: `backend/src/slices/friendship/**`, `backend/src/slices/map-presence/**` exact-action contracts, `backend/src/platform/outbox/event-payload-contract.ts`, `tests/unit/friendship-domain.test.mjs`, `tests/integration/friendship-*.test.mjs`, `tests/integration/contracts/events/friendship-events-contract.test.mjs`.

## Finding
- `semantic-fail`: `confirmFriendshipHandshakeCommand` idempotency fingerprint includes mutable server-derived request state.
- Evidence: `backend/src/slices/friendship/application/friendship-handshake-service.ts:115-129` hashes `existingRequestId: command.existingRequest?.requestId ?? null`.
- Why wrong: mutation contract requires request hash/fingerprint to represent stable client command intent/payload and MUST NOT include mutable server-derived eligibility/read-model context. A first confirm can succeed with `existingRequest = null`; after persistence, retrying the same `operation_id` will normally load the just-created request as `existingRequest`, changing the hash and causing `IDEMPOTENCY_MISMATCH` instead of replay/equivalent current state.
- Reproduction command result: a same-actor retry with the same `operation_id`, same request id, same actor/counterpart, same progress and same evidence, but with `existingRequest` set to the prior successful request, throws `IDEMPOTENCY_MISMATCH`.
- Missing test: `tests/integration/friendship-handshake-application.test.mjs` only replays the exact same in-memory command object where `existingRequest` remains absent, so it does not model normal post-persist retry behavior.

## Checked Risks
- `5 m` distance/window semantics: no direct break found; distance uses Haversine and enforces `> 5` rejection, counterpart window is `5 sec`, request expiry is `10 sec`.
- Stale/suspicious/display evidence: no direct acceptance found; domain requires `verified_location`, `clean`, `canAuthorizeExactActions === true`, valid timestamp and `<= 10 sec` age.
- Progress unlock bypass: no direct bypass found; handshake requires unlocked same-pair progress and `eligibleChatId`.
- Event payload leakage: no direct leak found; `friendship.*` payloads exclude coordinates, `verified_location`, location proof and distance evidence through allowlist/forbidden checks.
- Topic auth too broad: no proven break in local helper; it requires involved character membership and friendship id/self topic match.
- Scope creep: no UI, endpoint, persistence or admin-removal implementation found in this task surface.

## Cross-Boundary Impact
- The failure affects the application/idempotency boundary and would surface when persistence/endpoint wiring is added in later tasks. It can convert safe client retry of a successful first confirm into a false conflict, leaving users unable to recover from network timeout after creating a pending friendship request.

## Counterproposal
- Remove `existingRequestId` and any other server-derived mutable state from `hashFriendshipHandshakeRequest`.
- Add a regression test that first creates a waiting request, then retries the same `operation_id` with `existingRequest` populated from that result and expects replay/equivalent current state, not mismatch.

## How This Could Still Be Wrong
- If the future endpoint intentionally never loads `existingRequest` before idempotency lookup for first-confirm retries, this exact path would be avoided. That assumption is not encoded in the current application contract and is brittle against normal repository orchestration, so the implementation remains semantically unsafe.
