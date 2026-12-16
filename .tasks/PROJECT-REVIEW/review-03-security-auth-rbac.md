# Review 03: security/auth/RBAC

Дата: 2026-04-29

Scope: Telegram initData, HTTP-only cookies, session/RBAC trust, admin/moderator roles, audit, error envelopes, secret leakage, realism of tests.

## Findings

### HIGH: SameSite=None session cookie has no CSRF/origin defense

- Files: `backend/src/platform/auth/session-cookie.ts:11-18`, `backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts:81-89`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:33-48`, `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:28-35`
- Problem: session transport is an HTTP-only `Secure; SameSite=None` cookie. This is needed for Telegram WebView compatibility, but all protected mutations then rely on browser-sent cookies. I did not find CSRF token, Origin/Referer allowlist, Telegram WebApp origin validation, double-submit token, or equivalent check in the route surfaces.
- Impact: if a user/admin has an active session, a hostile page may be able to trigger state-changing `/api/v1/*` requests with the cookie attached. `operation_id` helps replay/idempotency, but does not prove user intent and does not stop first-time CSRF.
- Production control needed: add an explicit CSRF/origin control compatible with Telegram WebView before production. Cover admin role/geo/moderation mutations, logout, and user mutations.

### HIGH: Telegram initData can be replayed inside the TTL to mint new sessions

- Files: `backend/src/platform/auth/telegram-init-data.ts:49-57`, `backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts:71-80`, `tests/integration/auth-session.test.mjs:13-84`
- Problem: signature and `auth_date` are checked, but there is no nonce/query/user replay cache, no one-time use marker, and no binding to an existing device/session. Any copied valid `initData` can be submitted repeatedly within the default 24 hour TTL and creates a fresh session each time.
- Impact: leaked `initData` is effectively a 24 hour login credential. This conflicts with the security contract requirement that stale or replayed auth data fail, and makes raw initData leakage much more damaging.
- Production control needed: reduce TTL and add replay detection or session binding for Telegram auth attempts. Tests should include repeated signed `initData` reuse and expected denial or explicit documented exception.

### HIGH: Admin/moderation route handlers drop audit/outbox drafts for critical actions

- Files: `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:209-217`, `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:250-257`, `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:289-296`, `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:412-419`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:103-107`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:139-143`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:156-162`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:198-202`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:219-223`, `backend/src/slices/moderation-and-safety/application/moderation-commands.ts:324-331`, `backend/src/slices/moderation-and-safety/application/moderation-commands.ts:376-383`, `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:111-116`, `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:133-138`
- Problem: application commands create `auditEventDrafts` and sometimes `outboxEventDrafts`, but most presentation handlers return only `result.response`. Unlike chat search/context read, these handlers do not accept `commitAuditEvents` and do not persist or require persistence of the drafts.
- Impact: critical actions can succeed without durable audit at the HTTP boundary: role changes, admin character changes, geo mutations, report status changes, and case grant creation. This breaks the security contract and weakens incident investigation/non-repudiation.
- Production control needed: make audit persistence part of the same route/application transaction or fail closed if audit cannot be written. Add handler-level tests that assert audit commit for each critical endpoint, not only command-level draft creation.

### HIGH: Production sessions are only in-memory and are not role-revocation aware

- Files: `backend/src/platform/auth/session-store.ts:27-51`, `backend/src/platform/auth/session-store.ts:54-65`, `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:182-221`, `.memory-bank/contracts/security-and-platform.md:20-22`
- Problem: the available session store is `createInMemoryAuthSessionStore()`. It has no durable storage, no process/shared revocation list, no sliding TTL update on verification, and no hook that revokes admin/moderator sessions after role changes.
- Impact: production deployment with multiple processes or restarts cannot reliably enforce logout/revocation. A demoted admin/moderator may keep using an already active session if the production adapter builds RBAC context from stale session-side data. Even if roles are loaded separately, this code does not enforce the required role-change session revocation control.
- Production control needed: DB-backed session storage with rotation, server-side revoke, sliding expiry update, absolute lifetime, and role-change revocation semantics. Tests should cover logout after restart/multi-store and role downgrade invalidation.

### MEDIUM: RBAC trusts caller-supplied role context and has no canonical session-to-role resolver

- Files: `backend/src/platform/rbac/session-rbac.ts:13-17`, `backend/src/platform/rbac/session-rbac.ts:26-56`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:57-70`, `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:97-105`, `tests/admin/admin-geo-and-roles.test.mjs:10-12`, `tests/security/chat-search.test.mjs:9-11`
- Problem: protected handlers receive `actor?: SessionRbacContext` directly. The reviewed code does not show a trusted boundary that derives roles from the verified session/account record. Tests also pass synthetic objects like `{ roles: ["admin"] }` directly into handlers.
- Impact: if an HTTP adapter ever maps client-supplied data into this actor object, RBAC is bypassed. The current unit/integration tests can pass while missing a real auth-to-RBAC integration bug.
- Production control needed: one canonical middleware/adapter must derive `SessionRbacContext` only from verified session id plus server-side account roles. Add integration tests that start from cookie/session and prove client-provided role fields are ignored.

### MEDIUM: Role grant matrix is too broad for `role_admin`

- Files: `backend/src/platform/rbac/session-rbac.ts:37-39`, `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:529-533`
- Problem: `role_admin` can call `admin.role.update`, and the only special restriction is that non-`super_admin` cannot grant `super_admin`. There is no matrix preventing `role_admin` from granting `admin`, `geo_admin`, `role_admin`, or `moderator`.
- Impact: a `role_admin` account can potentially create broad admin accounts that gain chat search, character mutation, and geo mutation access. This may be intended, but it is not explicitly controlled in code and is risky for production.
- Production control needed: define a role grant matrix: who can grant, revoke, or self-assign each role. Add tests for `role_admin` attempting to grant `admin`, `role_admin`, and `moderator`.

### MEDIUM: Error messages are passed from internal errors without a per-code allowlist

- Files: `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts:227-248`, `backend/src/slices/moderation-and-safety/presentation/moderation-routes.ts:193-217`, `backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts:91-96`
- Problem: auth failures are generic, but admin/moderation handlers return `error.message` from domain/application errors directly. `details` is empty, which is good, but there is no per-code public-safe message allowlist at the envelope boundary.
- Impact: today messages look mostly safe. The production risk is that a future lower-layer error can include identifiers, validation internals, or policy details and be exposed automatically.
- Production control needed: map error codes to safe public messages in presentation. Keep raw causes only in server logs keyed by `trace_id`.

### MEDIUM: Tests are security-focused but not production-realistic enough

- Files: `tests/integration/auth-session.test.mjs:23-56`, `tests/admin/admin-geo-and-roles.test.mjs:10-18`, `tests/security/chat-search.test.mjs:9-20`, `tests/security/moderation-access.test.mjs:198-220`
- Problem: tests validate useful primitives, but they use in-memory sessions/repositories, deterministic session ids, direct function calls, direct synthetic actor roles, and fake audit commit callbacks. There is no real HTTP cookie round-trip, no cross-site/Origin negative test, no DB-backed session/audit persistence, no role downgrade invalidation, and no Telegram WebView cookie evidence.
- Impact: the suite can show green while production auth/session/RBAC wiring is unsafe.
- Production control needed: add end-to-end security tests through the real HTTP adapter once it exists: cookie auth only, no bearer/localStorage, CSRF/origin denial, role derivation from DB, audit persistence failure closes access, role change revokes active privileged sessions.

## Positive observations

- Telegram signature validation uses the documented HMAC flow and a constant-time hex comparison: `backend/src/platform/auth/telegram-init-data.ts:54-58`, `backend/src/platform/auth/telegram-init-data.ts:120-128`.
- Auth error envelopes do not echo raw `initData`: `backend/src/slices/account-and-character-onboarding/presentation/auth-telegram.ts:91-96`, `tests/integration/auth-session.test.mjs:58-84`.
- Session cookie is `HttpOnly`, `Secure`, `SameSite=None`, and scoped to `/api/v1`: `backend/src/platform/auth/session-cookie.ts:11-18`.
- Moderator broad chat search is denied, while case-grant context access is scoped and audited in the reviewed primitives: `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:111-151`, `backend/src/slices/moderation-and-safety/application/moderation-context-query.ts:89-146`.
- Chat search/context DTOs redact raw `verifiedLocation`, `telegramInitData`, session tokens, and expired media URLs by construction: `backend/src/slices/admin-geo-and-roles/application/admin-chat-search.ts:175-193`, `backend/src/slices/moderation-and-safety/application/moderation-context-query.ts:208-227`.

## Overall risk

Auth/session/RBAC primitives are reasonable for a skeleton, but not production-ready. The biggest blockers are cookie CSRF/origin protection, initData replay control, durable session/revocation, canonical session-to-role derivation, and durable audit commit on critical admin/moderator actions.
