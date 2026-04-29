---
description: Implementation plan for FT-015 Telegram notifications.
status: draft
---
# IMPL-FT-015 Telegram Notifications

## Source Artifacts
- `.memory-bank/features/FT-015-telegram-notifications.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/spec-backlog.md`

## Goals
- Implement protected Telegram webhook and notification dispatch foundation after matrix closure.

## Steps
- Close notification matrix.
- Implement webhook secret validation.
- Implement Telegram Update DTO validation requiring numeric `update_id`.
- Deduplicate duplicate/old Telegram `update_id` values before dispatch and ACK them without duplicate dispatch.
- Implement outbound dispatch for approved categories only.

## Expected Touched Files
- `backend/src/slices/telegram-notifications/**`
- `backend/src/platform/config/**`
- `tests/**`

## Tests
- Webhook secret validation, required numeric `update_id`, duplicate/old `update_id` ACK without duplicate dispatch and notification matrix contract tests.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`.

## UAT Steps
- Invalid webhook secret is rejected.
- Missing/nonnumeric Telegram `update_id` is rejected with a safe public error.
- Duplicate/old Telegram `update_id` is acknowledged without duplicate dispatch.
- Only matrix-approved categories send notifications.
