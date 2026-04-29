---
description: Decision log, assumptions and blockers for autonomous run.
status: active
---
# Autonomous Run Decision Log

## Decisions
- 2026-04-28: Use `doc/PRD.md` as PRD source because it is listed in `.memory-bank/spec-index.md` and exists in the workspace.
- 2026-04-28: Initial preflight incorrectly recorded no implementation code; continuation corrected this by running `/map-codebase` before further PRD delta work.
- 2026-04-28: Use `codex` as the only available execution engine; `claude` was not found on PATH.
- 2026-04-28: Resolve review P1 ownership drift by assigning ongoing status updates to `status-selection`, admin geo presentation/application to `admin-geo-and-roles`, and geo invariants to `geo-zones-and-spots`.
- 2026-04-28: Use strict MVP security defaults for location redaction, moderator/admin chat access and event payload readiness until later product/security decisions explicitly expand them.
- 2026-04-28: Use `synaps_dev` as the local application DB user for `DATABASE_URL`; keep `postgres` only for admin/bootstrap URL patterns.
- 2026-04-28: Application down migrations must not drop database-level `postgis`/`pgcrypto` extensions because the app role may not own them.
- 2026-04-29: Accept HTTP-only cookie session from `TASK-W0-010` as the working implementation default. Do not keep tasks blocked solely on missing production Telegram WebView cookie round-trip evidence; track that evidence as deployment-readiness risk.
- 2026-04-29: Admin chat search/read is approved for retained `glade`, `whisper`, `district` and `congress` chat types. Admin search requires allowlisted reason (`safety_investigation`, `user_support`, `abuse_prevention`, `legal_request`, `system_debug`), required non-empty case-insensitive query, max `20` matches, `10` before/`10` after context, sensitive redaction and mandatory audit without raw query/hash/content; `legal_request` is available to all admins. Moderator read remains report/case-grant-only.

## Assumptions
- Existing Memory Bank L1-L3 documents may already represent the PRD intake output; verify before regenerating specs.
- Existing implementation is a skeleton baseline; early tasks remain foundation/contract-first and must use `.memory-bank/architecture/codebase-baseline.md` before code changes.

## Blockers
- `TASK-W0-010` is not a scheduler blocker under the accepted HTTP-only cookie session default. Residual production Telegram WebView cookie round-trip evidence remains deployment-readiness risk.
- Auth/session/account-dependent foundation cards reviewed in refresh 09 are done: `TASK-FT001-001`, `TASK-FT001-003`, `TASK-FT012-001/002/003`, `TASK-FT013-001/002/003` and `TASK-FT016-001/002/003`.
- `TASK-FT005-004`, `TASK-FT006-003`, `TASK-FT011-002` and `TASK-FT013-004` are implemented and red-verified; the admin/moderation operational-access blocker is closed.
- `TASK-FT015-002` remains blocked by unresolved Telegram Update DTO/`update_id` validation precondition from red verification. Exact remaining question: what webhook Update DTO is accepted for dispatch, must `update_id` be required for every accepted update, are callback-like objects without `update_id` rejected or supported, and is duplicate/old `update_id` idempotency/dedup required before dispatch?
- Realtime foundation work is done through `TASK-FT016-003`; future event-producing tasks must still preserve topic authorization and payload allowlist contracts.
