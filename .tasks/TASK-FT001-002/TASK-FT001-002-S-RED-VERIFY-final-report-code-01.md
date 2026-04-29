---
description: Adversarial semantic verification report for TASK-FT001-002.
status: final
---
# TASK-FT001-002 Red Verification Report

## Semantic Verdict
- semantic-fail

## Top Substance Risks
- `operation_id` semantics are not implemented beyond a non-empty string check. `createAccountCharacterOnboarding` returns an `OperationLogDraft`, but does not provide replay behavior, mismatch detection, or a same-transaction boundary for account/character/skill/outbox writes as required by REQ-021 and the mutation/security contracts.
- The request fingerprint is semantically incomplete: it omits at least `accountId`, `characterId`, `uploadedAvatarUrl` and `actorCanSetSystemGender`. A repeated `operation_id` with materially different create intent could produce the same `requestHash`, which undermines future idempotency mismatch checks.
- Nickname safety policy likely overreaches: `normalizeNickname` rejects `_`, `*`, `#`, brackets and parentheses unconditionally. Because Telegram usernames commonly contain `_` and the domain falls back to `telegramUsername` when `nickname` is absent, valid Telegram-derived nicknames can fail onboarding even though FT-001 only requires rejecting nicknames that resemble code/path/HTML/SQL/markdown.

## Cross-Boundary Impact
- Account/Character split is structurally present, but idempotency/outbox behavior is only drafted, not actually integrated with platform `operation_log` and `outbox_events` semantics.
- No hidden HTTP/session/UI implementation was added; scope creep into Telegram auth or frontend was not observed.
- Starting status remains an opaque reference and does not duplicate status-selection rules, which is acceptable for this task scope.

## Architectural Concerns
- The application layer currently exposes `actorCanSetSystemGender` as a caller-controlled boolean. Without an auth/RBAC boundary in this task, this is acceptable only as an internal contract placeholder, but it must not be wired directly from request DTOs later.
- Business rules stayed inside the owning onboarding slice; no unjustified `shared` extraction was found.

## State/Data Consistency Concerns
- `onboardingCompleted` is computed from gender, geo consent and starting status, matching the scoped domain fields. It still relies on upstream auth/session and later presentation gating to satisfy full REQ-003.
- Migration ownership is correctly slice-named and tables are separate, but real DB execution remains unverified because `DATABASE_URL` was unavailable.

## Event Payload Privacy
- `character.created` outbox draft payload stays within the initial `character.*` allowlist shape and excludes Telegram ids, raw auth data and location fields.
- The payload includes `avatar_url`; this is acceptable only if future upload storage exposes public-safe avatar references, not private storage URLs.

## How This Could Still Be Wrong
- If a later persistence task treats the current `OperationLogDraft` as sufficient idempotency evidence, duplicate create commands can create inconsistent accounts/characters or silently accept divergent payloads under the same `operation_id`.
- If UI uses Telegram username as default nickname, users with common underscore usernames can be blocked by an overly broad markdown heuristic.

## Counterproposal / Escalation Path
- Do not close this as semantically complete until the onboarding application contract either implements idempotent replay/mismatch semantics with same-transaction persistence, or explicitly narrows TASK-FT001-002 to pure draft generation and creates a blocking follow-up before any endpoint wiring.
- Add nickname tests for Telegram username fallback with underscores and for actual markdown/code/path shapes separately.
