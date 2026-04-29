---
description: Adversarial semantic/security verification final report for TASK-FT014-002 Mini-Game Room Lifecycle.
status: final
---
# TASK-FT014-002 Red Verification Report

## SEMANTIC_VERDICT
- semantic-fail

## Top Substance Risks
- `backend/src/slices/local-minigame-foundation/application/mini-game-room-lifecycle.ts:184-186`, `215-216`, `240-242`, `257-258`, `274-278`, `298-299`: lifecycle mutation, outbox write and idempotency record are separate calls with no transaction/unit-of-work boundary. This violates `.memory-bank/contracts/security-and-platform.md` idempotency rule and `.memory-bank/contracts/mutation-contract.md` same-transaction state + `OutboxEvent` requirement.
- Failure mode: if repository state is saved and `outbox.write` or `idempotency.saveOperation` fails, retrying the same `operation_id` is not guaranteed to return the original result or equivalent current state. It can produce duplicate/partial events, persistence conflicts, or mismatch-like behavior after an already-applied mutation.
- Existing tests prove happy-path replay only after `saveOperation` succeeds; they do not inject failures between state write, outbox write and idempotency save.

## Hostile Hypotheses Checked
- Display location accepted: no evidence. `MiniGameLocationEligibility` only authorizes through `locationState = clean`, non-null `verifiedLocation` and `canAuthorizeExactActions = true`; event payload tests reject location leakage.
- Social spot rule bypass: no direct happy-path bypass found for normal service-created rooms. The rule relies on trusted `currentSocialSpotId` boundary input and room `spotId`; persistence still allows `spot_id NULL`, so repository-level integrity remains a follow-up hardening point, but not the primary fail.
- Idempotency hash mutable-state flaw: request hash correctly avoids mutable server-derived eligibility/trust/location state. The substantive flaw is atomic persistence of the idempotency record, not hash composition.
- Room lifecycle state machine: core invalid transitions are guarded for join/start/cancel/leave. No gameplay/reward/resource expansion found.
- Trust warning blocks participation: no evidence. `restricted` becomes warning data and join succeeds.
- Unsafe event payload leaks: no evidence in produced `mini_game.*` payloads; platform outbox contract recursively checks global forbidden field names.
- Cross-slice ownership drift: no direct mutation of map-presence or geo-zones state found; verified location and spot facts are treated as application boundary inputs.

## Cross-Boundary Impact
- The implementation emits `mini_game.*` events and owns important mutations, so it must satisfy the platform mutation contract, not only local domain invariants.
- Without atomic mutation/outbox/idempotency behavior, downstream realtime/SSE consumers may observe events for state that cannot be safely replayed or deduplicated under retry.

## Architectural Concerns
- The app service has repository/idempotency/outbox interfaces, but no enclosing transactional command boundary. That makes the implementation look disciplined while missing the contract-level reliability guarantee.
- This should remain inside `local-minigame-foundation` application/infrastructure boundary or platform idempotency/outbox unit-of-work primitives; no broad shared business abstraction is justified.

## State/Data Consistency Concerns
- Partial writes can leave `mini_game_rooms`, `mini_game_participants`, `mini_game_sessions`, outbox drafts and operation logs inconsistent.
- Same `operation_id` replay semantics depend on a successful final `saveOperation`, so the operation log is not authoritative for commands that partially committed.

## Operational Concerns
- Retry after transient outbox/idempotency storage failure can create hidden duplicate or missing event behavior.
- The current integration tests do not model repository/outbox/idempotency failures or assert atomic rollback/commit semantics.

## Future Maintenance Cost
- Later endpoint/persistence work may accidentally cement this non-atomic ordering into real DB code.
- Adding SSE delivery on top would increase the blast radius because event consumers would trust non-atomic outbox records.

## How This Could Still Be Wrong
- If a later infrastructure adapter wraps the entire service call, repository methods, outbox writer and idempotency store in one real DB transaction, the semantic risk could be resolved outside this file. No such transaction boundary is present in the changed code or task evidence.

## Counterproposal / Escalation Path
- Do not close the task as semantically safe until a follow-up fixes the command boundary.
- Add a transaction/unit-of-work interface that commits idempotency record, domain state and outbox event atomically, or move lifecycle persistence into a repository method that owns the same transaction.
- Add failure-injection tests proving rollback or safe replay when outbox/idempotency persistence fails after domain writes.
