---
description: Adversarial semantic/security verification report for TASK-FT003-002 Current Status Mutation.
status: final
---
# TASK-FT003-002 Red Verification Report

## Semantic Verdict
- semantic-fail.

## Finding
- P1: idempotency hash includes mutable eligibility state, so same `operation_id` + same client status payload can fail as `IDEMPOTENCY_MISMATCH` after family/friendship state changes. Evidence: `backend/src/slices/status-selection/application/current-status-mutation.ts:110-115` computes and compares `hashStatusMutationRequest(command.request, command.eligibility)`, and `hashStatusMutationRequest` serializes `hasActiveFamilyMembership` and `establishedFriendsCount` at `current-status-mutation.ts:194-203`.
- Contract drift: `.memory-bank/contracts/mutation-contract.md:13-17` and `.memory-bank/contracts/security-and-platform.md:101-106` require the idempotency record to fingerprint the request/payload and replay the original result for the same payload. Eligibility is authorization/domain context read from family/friendship, not the user's `SetCharacterStatusRequest`; it can legitimately change between first call and retry.
- Why this is disciplined-but-wrong: existing tests cover same eligibility replay and different preset mismatch, but not same body with changed eligibility. The implementation appears to satisfy AC locally while making retries depend on mutable neighboring-slice state.

## Checked Risks
- Custom status gate bypass: no direct bypass found inside the pure contract; custom statuses call `createCustomCurrentStatus` and `assertCustomStatusAllowed`.
- Active topic/preset mismatch: no issue found; preset and owning topic active state are checked before mutation draft.
- Event payload leaks: no concrete leak found in the producer path; `character.status_updated` uses the `character.*` group, top-level allowlist, recursive global forbidden checks and public topic authorization helper.
- Auth context overtrust: explicit actor remains a pure boundary input because auth/session repositories are absent; no runtime auth was claimed.
- Family/friendship ownership drift: no cross-slice writes found; eligibility remains explicit input, but it must not be included in the idempotency request hash.
- Persistence claims without repository: reports correctly describe draft/in-memory behavior; no durable repository was introduced.
- Endpoint/error contract drift: route metadata and public error envelope are aligned with `EndpointMap` and API contract for this skeleton scope.
- Scope creep into UI/map: none found.

## Hidden Assumption
- The implementation assumes eligibility is part of the idempotency payload identity. That is unsafe because eligibility is mutable server-side context and not the stable client command payload.

## Cross-Boundary Impact
- `status-selection` reads family/friendship-derived eligibility. If later repositories supply current eligibility on retry, unrelated family/friendship changes can break idempotent retry semantics for a previously accepted status mutation.

## Architectural Concern
- No new slice ownership drift was introduced, but the idempotency boundary mixes stable command identity with external social-state context. The fix should stay local to `status-selection` application tests/code.

## State/Data Consistency Concern
- A client retry after timeout may receive a mismatch instead of the stored original result, even though the user did not change the requested status payload. This can create false failure states and duplicate client recovery behavior.

## Operational Concern
- Network retries and client retry loops become time-dependent on family/friendship updates. This undermines the reliability purpose of `operation_id` for important mutations.

## Future Maintenance Cost
- Future persistence-backed idempotency would encode the same mistake if copied from the draft helper, making it harder to reason about mismatch errors across endpoints.

## How This Could Still Be Wrong
- If the team explicitly defines eligibility as part of the idempotency fingerprint, the implementation is internally consistent. Current contracts do not say that; they describe request/payload fingerprinting, and eligibility is not part of `SetCharacterStatusRequest`.

## Counterproposal
- Hash only the stable client request plus actor/operation scope already represented by the idempotency key, not mutable eligibility.
- Add a regression test: first custom status succeeds with `establishedFriendsCount: 7`; replay same `operation_id` and same `custom_text` with changed eligibility must replay the original result, not mismatch.
- Keep mismatch for same `operation_id` with a different preset/custom text.
