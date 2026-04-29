# TASK-MB-REVIEW S-04-R4 Security Final Re-Review

## Scope

Fresh-context final security re-review after latest fixes.

Requested prior blockers checked:
- concrete retention/deletion matrix
- concrete Telegram session lifecycle and token transport
- group and per-event outbox/SSE payload allowlist and topic authorization

Reviewed sources:
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/features/FT-001-account-and-character-onboarding.md`
- `.memory-bank/features/FT-015-telegram-notifications.md`
- `.memory-bank/features/FT-016-realtime-sse.md`
- `.memory-bank/runbooks/moderation-case-access.md`
- `.memory-bank/runbooks/secret-rotation.md`
- `doc/ARCHITECTURE.md`
- `.tasks/TASK-MB-REVIEW/TASK-MB-REVIEW-S-04-R3-final-report-docs-01.md`

## Findings

No blocking security findings remain for the requested prior blockers.

## Prior Blocker Resolution

### Concrete retention/deletion matrix: resolved

Evidence:
- `.memory-bank/contracts/security-and-platform.md:43-55` now defines concrete MVP retention durations for sensitive durable classes: recent location reports, location anomaly events, media messages, glade/district/congress text, whisper text, reports/context grants, blocks, audit events, operation logs and outbox events.
- `.memory-bank/contracts/security-and-platform.md:48-50` distinguishes user-visible message deletion from physical deletion after retention and moderation hold.
- `.memory-bank/contracts/security-and-platform.md:57` explicitly separates user-visible deletion, moderation hold, legal/admin hold and physical deletion/anonymization.

Assessment:
The R3 blocker is resolved. Storage-task agents no longer need to invent TTLs for the previously ambiguous sensitive data classes.

### Telegram session lifecycle/token transport: resolved

Evidence:
- `.memory-bank/contracts/security-and-platform.md:12-17` defines Telegram `initData` signature validation, bounded `auth_date` freshness, raw payload non-retention, session binding to Telegram user id and Account id, replay failure and protected runtime secret source.
- `.memory-bank/contracts/security-and-platform.md:18` chooses HTTP-only, Secure, SameSite-compatible cookie transport as the MVP default where supported by Telegram WebView deployment and blocks fallback bearer-token storage behind an ADR stop gate.
- `.memory-bank/contracts/security-and-platform.md:19-22` defines access session TTL, max absolute lifetime, re-auth rotation, staff-session revocation on role/security events, server-side logout invalidation and `localStorage` prohibition.

Assessment:
The R3 blocker is resolved at contract level. The remaining platform verification point is operational: implementation must test Telegram WebView cookie support before coding any bearer-token fallback, as already required by the ADR stop gate.

### Group and per-event outbox/SSE allowlist/topic auth: resolved

Evidence:
- `.memory-bank/contracts/security-and-platform.md:66-70` requires per-event allowlisting before implementation and forbids raw Telegram auth data, secrets and unredacted sensitive data in outbox/audit/SSE payloads.
- `.memory-bank/contracts/security-and-platform.md:72-84` defines an initial event-group payload allowlist and forbidden payload classes for `character.*`, `map.*`, chat, whisper, friendship, family, congress, report and mini-game events.
- `.memory-bank/contracts/security-and-platform.md:86-90` defines SSE topic authorization: authenticated character session, own character, visible viewport, authorized chats, family membership, report ownership or moderator/admin case grant, plus viewport-constrained map topics and no unauthorized historical replay.
- `.memory-bank/contracts/security-and-platform.md:92-103` adds initial per-event constraints for auth, character/profile/settings/location events, map marker updates, chat messages, whisper messages, friendship, family, report and mini-game events.

Assessment:
The R3 blocker is resolved for Memory Bank approval. Event-producing implementation tasks still must instantiate these constraints as concrete DTO/schema tests, but the normative security contract is no longer only group-level.

## Non-Blocking Residual Risks

- Cookie-based session implementation should include explicit CSRF/origin checks in the auth task acceptance criteria, but the current contract's HTTP-only Secure SameSite default plus ADR stop gate is sufficient for this review stage.
- Display-location precision remains gated by `.memory-bank/contracts/security-and-platform.md:27`; this is acceptable because the blocker under review was outbox/SSE payload and topic auth, not final map precision policy.
- Telegram notification categories remain partially open in `.memory-bank/features/FT-015-telegram-notifications.md:16-17`, but webhook secret validation and secret handling are covered by `.memory-bank/features/FT-015-telegram-notifications.md:18` and `.memory-bank/runbooks/secret-rotation.md:10-20`.

## Final Assessment

The latest fixes resolve the S-04-R3 blocking concerns. The security/platform contract now provides implementable MVP defaults for retention/deletion, Telegram auth/session lifecycle and token transport, and outbox/SSE payload/topic authorization. Remaining items are normal implementation-level verification requirements, not Memory Bank approval blockers.

VERDICT: APPROVE
