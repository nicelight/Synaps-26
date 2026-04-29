---
description: Adversarial semantic verification for TASK-FT011-001 Congress Chat Access And Messages.
status: final
---
# TASK-FT011-001 Red Verification

## Semantic Verdict
- semantic-fail

## Top Substance Risks
- Idempotent replay returns stored message/outbox body before checking current congress access, so permission loss can still reveal prior private congress content.
- Request fingerprint includes mutable server-derived access context (`familyId` from current access), causing unstable replay/mismatch behavior after membership changes.
- Congress message DB guard does not verify current `families.state = 'active'` on message insert/update.

## Hidden Assumptions
- No approved spec exception allows returning congress message bodies to actors after elder/member access is revoked.
- Active member/elder rows may remain temporarily present even if family lifecycle state changes.

## Cross-Boundary Impact
- Impacts `congress-chat` application semantics, platform idempotency contract, security event/body exposure rules and `family-foundation` lifecycle persistence boundary.

## Architectural Concerns
- No UI, admin/moderation, presentation endpoint or realtime scope creep found.

## State/Data Consistency Concerns
- Application denies inactive family when correct family state is supplied, but persistence does not enforce the same invariant for message writes.

## Operational Concerns
- Retry/replay behavior can produce false confidence in revocation guarantees and unstable client outcomes after access changes.

## Future Maintenance Cost
- Leaving replay authorization and payload redaction ambiguous will make SSE/notification integration riskier when FT-016 consumes outbox events.

## How This Could Still Be Wrong
- If product/security explicitly approves replaying historical message-send responses after permission loss, the replay issue becomes a spec decision rather than a bug. Current specs do not approve that.

## Counterproposal / Escalation Path
- Require current access check before returning replayed private content, or return a redacted idempotent acknowledgement after revocation.
- Remove mutable access context from the request hash.
- Add DB active-family validation for congress message writes and regression tests for archived family and post-revocation replay.
