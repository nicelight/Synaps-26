---
description: Second red verification report for TASK-FT007-002 after idempotency fix.
status: active
---
# TASK-FT007-002 Red Verification R2 Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass

## Scope
- Owning slice: `district-chat`.
- Owning contour: User contour / Telegram Mini App backend API.
- Touched layers reviewed: `application`, `presentation`, integration and event-contract tests.
- Shared extraction: not justified and not introduced.

## Hostile Hypotheses Checked
- Replay before live authorization could still fail after the actor leaves the district.
- Different-payload reuse after leaving the district could incorrectly return `LOCATION_NOT_IN_DISTRICT` instead of stable mismatch.
- Moving replay before live authorization could accidentally allow first-time writes from outside the district.
- The fix could introduce unsafe outbox payload fields, coordinate/topic leakage, or broader recipient authorization drift.

## Evidence
- Code review: `backend/src/slices/district-chat/application/district-message-command.ts:99-107` computes the idempotency key/hash and resolves stored replay/mismatch before `assertCanWriteDistrictChat` at line 109.
- Replay after leaving district is covered by `tests/integration/district-chat-write-access.test.mjs:180-203` and returns `idempotency.replayed === true` with the original result metadata.
- Different-payload reuse after leaving district is covered by `tests/integration/district-chat-write-access.test.mjs:205-225` and returns `IDEMPOTENCY_MISMATCH`.
- First-time live authorization still applies: new sends without an existing idempotency record still reach `assertCanWriteDistrictChat`, and outside/stale/suspicious/boundary cases remain covered in `tests/integration/district-chat-write-access.test.mjs:94-146` plus presentation envelope coverage at lines 227-256.
- Payload/topic containment remains unchanged and contract-tested in `tests/integration/contracts/events/district-chat-events-contract.test.mjs:11-101`.
- Gate run: `npm run build && node --test "tests/integration/district-chat-write-access.test.mjs" "tests/integration/contracts/events/district-chat-events-contract.test.mjs"` PASS, 12/12 tests passing.

## Cross-Boundary Impact
- The district write rule remains local to `district-chat`: live first-time writes require clean server-side `verifiedLocation`, exact-action authorization, containment and boundary accuracy.
- The platform mutation contract is now respected for existing records: same payload replay returns the original result equivalent, and different payload reuse returns stable mismatch before mutable geo eligibility is re-evaluated.
- No new durable persistence or cross-slice shared abstraction was added by the fix.

## Security And Payload Review
- `district_chat.message_sent` payload still contains only approved message, author public, revision and timestamp fields.
- Raw `verified_location`, exact coordinates, location proof, auth tokens and nested forbidden fields remain rejected by the outbox contract tests.
- Topic keys still use `district:{district_id}` with URL-safe opaque district ids only; coordinate-like topic ids are rejected.
- `canReceiveDistrictChatTopic` remains a contract helper based on authenticated subscriber plus readable district ids; delivery-time authorization remains a later FT-016/runtime adapter responsibility per contract.

## Remaining Assumptions
- The in-memory idempotency store remains a task-scope stand-in; durable `operation_log` plus same-transaction message/outbox persistence is still required before production wiring.
- Existing idempotency replay requires `actor.characterId` and an active district record before checking stored records. That is acceptable for this task because the replay contract being verified is mutable location authorization, not deleted/disabled district historical replay semantics.

## How This Could Still Be Wrong
- If product/platform intent changes to require current authorization for every replay, the mutation contract must be amended. Under the current contract, the implemented order is correct.
- If future persistence stores idempotency records independently of active district lookup, disabled/missing-district replay semantics will need an explicit contract decision.

## Counterproposal / Escalation Path
- No blocker found for this fix. Carry forward durable persistence and delivery-time topic authorization as separate implementation tasks.
