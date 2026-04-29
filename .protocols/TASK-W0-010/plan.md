---
description: Execution plan for TASK-W0-010.
status: active
---
# TASK-W0-010 Plan

## Steps
1. Add testable Telegram `initData` validation adapter under platform auth.
2. Add HTTP-only Secure SameSite=None session cookie creation, verification/extraction and clear primitives.
3. Add `/api/v1/auth/telegram` presentation handler using generic public-safe errors and no token-bearing response body.
4. Add route/controller tests for valid auth, invalid auth, cookie verification/extraction/clear and anti-leak expectations.
5. Update Memory Bank/backlog from blocked to done after verification, preserving production WebView evidence as residual deployment gate.

## Verification Targets
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run db:verify` only if DB changes are introduced.

## Non-Goals
- No durable session table or DB migration in this unblocker.
- No bearer token fallback, localStorage, sessionStorage or JS-readable cookie.
- No Telegram WebView manual evidence generation.
