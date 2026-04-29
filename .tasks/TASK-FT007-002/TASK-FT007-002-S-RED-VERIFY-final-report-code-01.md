---
description: Red verification report for TASK-FT007-002 District Write Access.
status: active
---
# TASK-FT007-002 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-fail

## Top Substance Risks
- `backend/src/slices/district-chat/application/district-message-command.ts:87-105` performs current district write authorization before idempotency replay lookup. A same-actor, same-`operation_id`, same-payload retry after the original successful write but after the actor leaves the district now fails with `LOCATION_NOT_IN_DISTRICT` instead of returning the original result.
- This violates `.memory-bank/contracts/mutation-contract.md:13-18` and `.memory-bank/contracts/security-and-platform.md:101-106`, which require same-payload replay to return the original result or equivalent current state. The request hash correctly avoids mutable server context, but the control flow still depends on mutable location state before replay.
- Existing tests prove duplicate replay only while the actor is still inside the district. They miss the hostile retry case where network/client retry happens after movement or after exact-action eligibility expires.

## Evidence
- Targeted gates still pass: `npm run build && node --test "tests/integration/district-chat-write-access.test.mjs" "tests/integration/contracts/events/district-chat-events-contract.test.mjs"`.
- Counterexample executed against built code: first send inside district succeeds; same request with same idempotency store after moving outside returns `REPLAY_ERROR LOCATION_NOT_IN_DISTRICT`.

## Cross-Boundary Impact
- District write authorization itself is correctly tied to `verifiedLocation`, clean exact-action evidence and district containment for new sends.
- The idempotency break affects the platform mutation boundary, not only district-chat: clients cannot safely retry an already accepted important mutation if mutable geo state changes between first processing and retry.

## Architectural Concerns
- No runtime DB repository or same-transaction persistence was added by task scope. That is consistent with the local contract scope, but the semantic failure means the contract is not yet safe to wire to durable `operation_log`/message/outbox persistence.
- No unjustified shared extraction or slice ownership drift was found.

## State/Data Consistency Concerns
- A replay denial can make the client believe a previously committed district message failed, creating client/server state divergence once durable persistence is introduced.
- This is not the same as "leaving district still writes": the duplicate replay should not create a new write, but it should return the prior result for the same idempotency key and payload.

## Security/Privacy Concerns
- `district_chat.message_sent` payload construction does not include raw location proof, exact coordinates or verified-location fields.
- Topic key shape rejects coordinate-like district ids; topic authorization remains a contract helper based on caller-supplied readable districts and must be rechecked at delivery time when FT-016/realtime is implemented.

## How This Could Still Be Wrong
- If the team intentionally wants idempotency replays to require current write authorization, the mutation contract must be changed explicitly. Under current contracts, this implementation is semantically wrong.

## Counterproposal / Escalation Path
- Check the idempotency store before mutable geo authorization. If a record exists, compare the stable request hash and return replay/mismatch before evaluating current location.
- For new operations with no idempotency record, keep the current clean verified-location, containment and boundary-accuracy checks.
- Add regression coverage: first send inside district, same operation replay after leaving district returns `replayed: true` and does not create a new outbox/message draft.
