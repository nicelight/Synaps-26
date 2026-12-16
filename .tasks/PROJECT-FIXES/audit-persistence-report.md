# Audit Persistence Foundation Report

Date: 2026-04-29

## Scope
- Closed the obvious durable audit foundation gap from `bug_findings.md` items 12-13.
- Owning capability: `platform/audit`.
- Integrated route boundaries: Admin `/admin/chat-search` and moderation report-context message read.
- Touched layers: infrastructure/storage contract and presentation boundary wiring.

## Changes
- Added `audit_events` migration with actor, action, reason, target, safe JSON metadata and timestamp columns.
- Added platform audit store interface plus in-memory and PostgreSQL-shaped implementations.
- Added metadata safety checks so obvious raw query/body/auth/location fields fail before audit persistence.
- Kept backwards-compatible `commitAuditEvents` callbacks for existing tests/callers.
- Added optional injected `auditStore` support to admin chat search and moderation context read handlers.
- Wired the current HTTP shell to an in-memory audit store instead of a no-op audit callback for those audited routes.

## Verification
- `npm run lint` passed.
- `npm run typecheck` passed.
- `npm test` passed.
- `npm run db:verify` passed on configured PostgreSQL/PostGIS database.

## Residual Gaps
- This is a foundation, not full production wiring: most admin/moderation mutation commands still return audit drafts and are not all wired into durable audit persistence.
- `audit_events` persistence is available through an injected store; no complete production HTTP dependency injection/bootstrap with a real PostgreSQL pool was added.
- Audit-before-content remains limited by existing query/application shape; handlers still commit before returning content, but search/context adapters may read before final audit persistence.
- No retention job for 730-day audit expiry was added.
- No broad audit viewer/export surface was added.
