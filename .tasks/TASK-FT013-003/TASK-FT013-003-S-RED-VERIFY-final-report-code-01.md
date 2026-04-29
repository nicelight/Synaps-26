---
description: Adversarial security and semantic verification report for TASK-FT013-003.
status: final
---
# TASK-FT013-003 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass
- Reason: no proven semantic/security blocker was found in the reviewed admin geo grouped-list, city route, Web Admin adapter and tests surface. Backend RBAC remains authoritative; moderators can read grouped admin geo locations but cannot mutate geo or roles; normal users cannot read the admin geo list; district/spot mutations still reuse FT-004 validation and prior disable-state guards.

## Reviewed Surface
- Specs/contracts: `FT-013-admin-geo-and-roles.md`, `FT-004-geo-zones-and-spots.md`, `EP-005-operations-realtime-extensions.md`, `requirements.md`, `doc/ARCHITECTURE.md`, `security-and-platform.md`, `api-contract.md`, `mutation-contract.md`, `data-model-contract.md`.
- Task artifacts: `.protocols/TASK-FT013-003/*`, `.tasks/TASK-FT013-003/TASK-FT013-003-S-IMPL-final-report-code-01.md`.
- Prior red reports: `TASK-FT013-001` initial red, red-fix and R2 red-verification reports; `TASK-FT013-002` red-verification report.
- Code/tests: `backend/src/slices/admin-geo-and-roles/**`, `backend/src/platform/rbac/session-rbac.ts`, `backend/src/platform/outbox/event-payload-contract.ts`, `backend/src/slices/geo-zones-and-spots/**`, `frontend-admin/src/features/geo/index.ts`, `frontend-admin/src/index.ts`, `tests/admin/admin-geo-and-roles.test.mjs`.

## Hostile Checks
- Moderator geo mutation: pass. `admin.geo.mutate` is granted only to `geo_admin`, `admin` and `super_admin`; moderator calls to city mutation route return `ADMIN_ONLY`.
- Moderator role mutation/escalation: pass. Role updates still require `admin.role.update`; moderators cannot appoint moderators/admins.
- Normal user admin geo list read: pass. `queryAdminGeoLocations` calls `requirePermission(actor, "admin.geo.read")`; `user` role and missing actor are denied by platform RBAC.
- Frontend-admin role trust: pass. The frontend adapter only exposes route constants, grouped rows and action labels; mutation authority remains on backend RBAC.
- Grouped list leakage: pass for current Admin/Moderator contour contract. The grouped admin list returns city/district/spot public identity, state, kind/code and revision only; it does not include exact coordinates, `verified_location`, auth/session data, admin-only character fields or chat content. Disabled and `other` spot state/kind visibility is admin-contour data, not exposed through normal user FT-004 spot queries.
- City/district/spot association confusion: pass. Grouping uses `city_id` for cities/districts/spots, nests spots under matching `district_id`, and keeps unassigned spots separate. The implementation does not treat a spot as a district or mutate district chat identity.
- Disable semantics regression: pass. District/spot disable still rejects active-state disable requests and emits disabled state in response/outbox/audit. City disable derives disabled response/audit state from mutation intent.
- FT-004 validation reuse: pass. District and spot commands still call `validateDistrict`/`validateSpot`; short codes are normalized by `assertSpotShortCode`.
- Idempotency/audit drift: pass for pure-contract implementation. Important admin mutations require `operation_id`; actor-scoped idempotency keys and payload hashes remain in place; geo/role/character mutations produce audit drafts. City mutations are audited and still intentionally have no city outbox event because the current EventPayloadSpec names `geo_zone.*`, `district.*` and `spot.*`, not city events.
- Outbox/payload safety: pass. Geo and character outbox drafts are checked against allowlists plus recursive forbidden-field checks. No broad SSE/public publication path was added.
- Broad chat/admin scope creep: pass. No `/admin/chat-search`, chat browsing, break-glass shortcut or moderator chat-history surface was added.

## Residual Risks / Non-Blocking
- Persistence remains future work. This task is still a pure-contract/in-memory foundation, so same-transaction DB state, `operation_log`, audit and outbox persistence must be re-verified when repository wiring is added.
- `AdminUpdateCharacterGenderRequest.public_nickname` from `TASK-FT013-002` remains a hardening candidate but is not introduced by this task and is not a current blocker.
- The grouped-list `district_id` filter keeps all cities in the response when no `city_id` filter is provided, with only the selected district populated. This may be a UX/API precision issue, not a security blocker, because only `admin.geo.read` actors can call the endpoint and city public names are already admin-list scope.

## Verification Evidence
- PASS: `npm run typecheck`
- PASS: `node --test tests/admin/admin-geo-and-roles.test.mjs`

## How This Could Still Be Wrong
- Future HTTP binding could accidentally expose `/api/v1/admin/geo/locations` without constructing `SessionRbacContext`; route integration must keep backend auth/session middleware authoritative.
- Future public map/SSE adapters could misuse admin grouped-list DTOs instead of FT-004 user spot queries; keep admin and normal-user geo DTOs separate.
- Future persistence could bypass these application commands; DB-backed admin geo tasks should test RBAC, idempotency, audit/outbox and FT-004 disabled/non-MVP visibility again.

## Counterproposal / Escalation Path
- No semantic blocker. Keep the next integration task focused on persistence-bound proof that admin geo mutations and grouped reads remain behind backend RBAC and that normal FT-004 user queries see only active `social`/`trash` spots.
