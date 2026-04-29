---
description: Implementation plan for FT-013 Admin geo and roles.
status: draft
---
# IMPL-FT-013 Admin Geo And Roles

## Source Artifacts
- `.memory-bank/features/FT-013-admin-geo-and-roles.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/contracts/security-and-platform.md`

## Goals
- Implement Web Admin roles, admin-only character changes, geo markup UI/commands and family/report read views.

## Steps
- Implement admin RBAC and role/admin-character mutations.
- Implement admin geo commands using FT-004 validation contracts.
- Add Web Admin location list grouped by city/district and map actions.
- Implement admin chat search/read for retained `glade`, `whisper`, `district` and `congress` history with allowlisted reason, required non-empty case-insensitive query, max `20` matches, `10` before/`10` after context, sensitive redaction and audit without raw query/hash/content.

## Expected Touched Files
- `backend/src/slices/admin-geo-and-roles/**`
- `frontend-admin/src/features/**`
- `backend/src/db/migrations/**`
- `tests/**`

## Tests
- Admin RBAC, role audit, geo admin flows, admin-only character changes e2e/integration.
- Admin chat search security coverage for admin-only RBAC, moderator denial, allowlisted reasons, required query, case-insensitive matching, max `20` matches, `10` before/after context, retention/hold filtering, sensitive redaction and audit without raw query/hash/content.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`, admin e2e.

## UAT Steps
- Admin creates/updates/disables district/spot and moderator cannot appoint moderators; admin chat search rejects missing reason/query and never audits raw query/hash/content.
