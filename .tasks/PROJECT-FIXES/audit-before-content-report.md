# Audit Before Content Report

Date: 2026-04-29

## Scope
- Closed `bug_findings.md` item 11 for admin/moderation chat-content access ordering.
- Owning slices: `admin-geo-and-roles` for `/admin/chat-search`, `moderation-and-safety` for report context messages.
- Touched layers: application preparation/read split and presentation route boundary.

## Changes
- Added validated audit-intent preparation functions before content reads:
  - `prepareAdminChatSearchAccess`
  - `prepareModerationContextRead`
- Added prepared read functions that run only after route-level audit commit:
  - `readPreparedAdminChatSearchMessages`
  - `readPreparedModerationContextMessages`
- Updated HTTP handlers to fail closed when audit commit fails before calling message repositories/adapters.
- Kept audit payloads free of raw query, query hash and message/content fields.
- Added regression assertions that the admin search repository and moderation context adapter are not called when audit commit fails.

## Verification
- `npm run lint` PASS
- `npm run typecheck` PASS
- `npm test` PASS
- Targeted checks also passed:
  - `node --test tests/security/chat-search.test.mjs`
  - `node --test tests/security/moderation-access.test.mjs`

## Residuals
- The pre-content audit intent records `result_count`/`context_count` as `null` at HTTP boundary because content has not been read yet. Direct application helpers still return post-read audit drafts for existing non-route tests, but routes now prioritize fail-closed audit-before-content.
- This does not implement a richer two-phase audit update or durable production wiring beyond the existing audit store abstraction.
