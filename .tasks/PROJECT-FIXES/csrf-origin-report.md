# CSRF Origin Guard Report

Date: 2026-04-29

## Scope
- Closed `bug_findings.md` item 14 at foundation-fix level.
- Owning capability: `security/platform`.
- Contours: User/Admin HTTP cookie-auth routes; Telegram webhook remains a separate secret-auth contour.
- Touched layers: platform HTTP presentation/bootstrap, security contract/docs, env example and smoke tests.

## Changes
- Added a minimal origin guard in `backend/src/platform/http/server.ts` for state-changing requests that include the session cookie.
- Allowed origins are read from `CSRF_ALLOWED_ORIGINS`, with fallback inclusion of configured `CORS_ALLOWED_ORIGINS`, `PUBLIC_APP_ORIGIN` and `PUBLIC_ADMIN_ORIGIN`.
- Guard accepts `Origin` first and falls back to `Referer` origin when `Origin` is absent.
- Missing, `null`, malformed or unlisted origins return `403` with safe `CSRF_ORIGIN_FORBIDDEN` error envelope.
- `/api/v1/telegram/webhook` is explicitly excluded from the cookie-origin guard and remains protected by Telegram webhook secret validation.
- Added smoke coverage for allowed origin, missing/evil origin on cookie-auth logout mutation and public non-cookie GET unaffected.
- Documented `CSRF_ALLOWED_ORIGINS` in `.env.example` and the security contract.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm run build && node --test tests/smoke.test.mjs`: PASS, including `backend HTTP bootstrap guards cookie-auth mutations by origin`.
- `npm test`: FAIL on unrelated existing security assertion in `tests/security/moderation-access.test.mjs:218`; expected `payload.result_count` to be `null`, actual was `1`.

## Residuals
- Full production readiness still needs real Telegram WebView cookie/origin round-trip evidence.
- Final deploy CORS/CSRF policy should be validated with production origins and hosting/proxy behavior.
- Session store remains in-memory per existing bug findings; this fix only addresses origin defense for cookie-auth mutations.
- Full suite failure is outside this CSRF/origin scope and should be handled separately unless the audit payload contract is intentionally updated.
