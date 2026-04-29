---
description: Adversarial semantic/security verification report for TASK-FT011-001 Congress Chat Access And Messages.
status: final
---
# TASK-FT011-001 Red Verification Report

## Semantic Verdict
- semantic-fail

## Findings
- High: `sendCongressMessage` returns stored idempotent results before re-checking current congress access (`backend/src/slices/congress-chat/application/congress-message-command.ts:83-91`). A retry with the same actor and `operation_id` after losing active elder/member rights can still return the original `message.body` and `outboxEventDraft.payload.body` if the request hash matches. This violates the FT-011/REQ-016 revocation intent and the security contract's delivery-time authorization posture for private chat bodies.
- High: `hashCongressMessageRequest` includes `command.access.family?.familyId` (`backend/src/slices/congress-chat/application/congress-message-command.ts:84`, `171-173`). That value is server-derived access/read-model state, not a stable client command payload. If access context changes to `null` after revocation, the same client command can become `IDEMPOTENCY_MISMATCH` instead of replay/resync-safe handling, which conflicts with the mutation contract rule that request fingerprints must not include mutable eligibility context.
- Medium: DB guard for `congress_chat_messages` verifies chat-family match, active membership and active elder rows, but does not re-check `families.state = 'active'` (`backend/src/db/migrations/0009_congress_chat.ts:47-93`). If a family is archived while active member/elder rows remain, direct persistence can still insert congress messages despite FT-011 requiring active family access.

## Checked Hostile Hypotheses
- Non-elder/member access: domain/application tests and guards deny missing member, left/leave-requested member and missing/removed elder.
- Inactive family access: domain chat creation denies inactive family, but message DB boundary has the gap above.
- Elder leave/removal revocation: normal send/read paths deny removed elder or inactive member; replay-before-auth remains a revocation gap.
- Event payload leaks: the producer allowlist rejects location/auth/media-url forbidden fields recursively; full message body is present only under the approved `congress.*` internal event contract, but replay can expose it to a no-longer-authorized actor.
- Admin/moderation/UI/realtime scope creep: no runtime code for admin, UI, presentation endpoints or realtime transport was added.

## Cross-Boundary Impact
- The idempotency issue crosses `congress-chat` application semantics and the platform mutation/security contracts.
- The DB issue crosses `congress-chat` persistence with `family-foundation` lifecycle state.

## How This Could Still Be Wrong
- If the intended product rule explicitly allows idempotent retries to return old private message bodies after permission loss, the replay finding would need a spec exception. No such exception is present in FT-011, REQ-016, mutation contract or security contract.

## Counterproposal / Escalation Path
- Re-check current `assertCanAccessCongress` before returning any replayed message body/outbox-bearing result, or return a redacted/idempotent acknowledgement after permission loss.
- Hash only stable client command intent/path payload, not mutable access context.
- Add a DB trigger check that the referenced `families` row is still `active` when inserting/updating congress messages.
- Add regression tests for same `operation_id` retry after elder removal/member leave and archived-family DB insertion.
