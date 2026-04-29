---
description: Execution plan for TASK-FT001-003 onboarding UI flow.
status: active
---
# TASK-FT001-003 Plan

## Inputs Basis
- Rich task-card fields found in `.memory-bank/tasks/backlog-w1.md`.
- Implementation plan found in `.memory-bank/tasks/plans/IMPL-FT-001.md`.
- Fallback not required beyond linked FT/REQ/contracts.

## Steps
1. Inspect existing frontend shell, onboarding code, auth helpers and tests.
2. Implement cookie-session auth integration without client token persistence.
3. Implement required onboarding UI steps: auth/session status, profile/gender, geo consent, starting status.
4. Add or update tests for required path, safe errors and token-storage prohibition.
5. Update protocols, task report, backlog status and changelog.
6. Run `npm run lint`, `npm run typecheck`, `npm test`.

## Acceptance Targets
- New user cannot reach map until onboarding is complete.
- Telegram Mini App auth posts `initData` to `/api/v1/auth/telegram` and relies on cookie session for follow-up requests.
- Frontend sends `operation_id` for profile, geo consent and starting status mutations.
- Geo-denial UI shows the required product text and remains blocked.
- Mobile-safe UI is preserved.
