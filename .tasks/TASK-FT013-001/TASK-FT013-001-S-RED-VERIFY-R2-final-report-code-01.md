---
description: Repeat adversarial security and semantic verification report for TASK-FT013-001 after semantic-fix.
status: final
---
# TASK-FT013-001 Red Verification R2 Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass
- Reason: the prior semantic-fail is resolved. District/spot disable commands now reject active-state disable requests before idempotent result construction and cannot emit response, audit or outbox drafts that represent a disabled operation as active.

## Reviewed Surface
- Prior red report: `.tasks/TASK-FT013-001/TASK-FT013-001-S-RED-VERIFY-final-report-code-01.md`.
- Red-fix report: `.tasks/TASK-FT013-001/TASK-FT013-001-S-REDFIX-final-report-code-01.md`.
- Specs/contracts: `FT-013-admin-geo-and-roles.md`, `FT-004-geo-zones-and-spots.md`, `IMPL-FT-013.md`, `security-and-platform.md`, `mutation-contract.md`, `api-contract.md`, `data-model-contract.md`, `state-machines-baseline.md`, `doc/ARCHITECTURE.md`.
- Code/tests: `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts`, `backend/src/slices/admin-geo-and-roles/application/admin-events.ts`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts`, `backend/src/platform/rbac/session-rbac.ts`, `backend/src/platform/outbox/event-payload-contract.ts`, `backend/src/slices/geo-zones-and-spots/domain/geo-zone-validation.ts`, `tests/admin/admin-geo-and-roles.test.mjs`.

## Hostile Checks
- District disable active-state bypass: fixed. `adminMutateDistrictCommand` normalizes the request before FT-004 validation and idempotent build; `mutation: "disable"` with `state: "active"` throws `GEO_DISABLE_STATE_REQUIRED`.
- Spot disable active-state bypass: fixed. `adminMutateSpotCommand` applies the same pre-build guard; `spot.disabled` cannot be produced with `state: "active"` through the reviewed command path.
- Disabled-state event consistency: response, `geo_zone.updated`, `district.updated`/`spot.disabled` and admin audit payloads are built from the normalized request and tests assert disabled state propagation.
- Disabled timestamp invariant: preserved through FT-004 `validateDistrict`/`validateSpot`; disabled state still requires `disabled_at`, and active state still forbids `disabled_at`.
- RBAC: `admin.geo.mutate` remains limited to `geo_admin`, `admin` and `super_admin`; `admin.role.update` remains limited to `role_admin`, `admin` and `super_admin`. Moderator escalation is denied by permission mapping and covered by test evidence.
- Moderator role escalation: no moderator-to-moderator/admin grant path was found; role updates require admin role-update permission and super-admin grants require a super-admin actor.
- Idempotency: actor-scoped key plus operation type and `operation_id` remain intact; changed payload replay fails with `IDEMPOTENCY_MISMATCH`. The disable fix includes normalized request state in the request hash.
- Audit/outbox safety: role and geo mutation drafts avoid forbidden auth/session/location fields; outbox drafts pass allowlist and recursive forbidden-field checks.
- Validation and error safety: district/spot commands still reuse FT-004 geometry/state/short-code validation; presentation returns stable error envelopes with empty `details`.

## Cross-Boundary Impact
- Owning slice remains `admin-geo-and-roles`; it calls `geo-zones-and-spots` validation contracts instead of duplicating geo-domain invariants.
- FT-004 active/disabled visibility semantics are no longer undermined by admin disable commands in this foundation surface.
- No runtime persistence, Web Admin UI, admin character special-field mutation or broad chat search was added in the fix.

## Residual Assumptions
- This task still operates as an application/presentation foundation without DB persistence. Same-transaction persistence of state, operation log and outbox remains a downstream integration requirement.
- Current route handlers receive trusted `SessionRbacContext` from auth/session wiring; forged context prevention belongs to the surrounding auth middleware, not this pure command surface.
- District disable uses `district.updated` plus `geo_zone.updated`; this matches the existing EventPayloadSpec surface because no `district.disabled` event type is currently defined.

## Verification Evidence
- PASS: `npm run build && node --test tests/admin/admin-geo-and-roles.test.mjs`.
- Regression tests cover active-state district/spot disable rejection and disabled-state response/outbox/audit behavior.

## How This Could Still Be Wrong
- A future persistence/UI task could bypass these application commands or persist a different state; downstream tasks must keep `/admin/geo/*` wired through this command boundary or repeat equivalent guards.
- If specs later require disable endpoints to derive `disabled_at` automatically instead of requiring it from command input, that is a product/API refinement, not a current semantic failure.

## Counterproposal / Escalation Path
- No blocker. Keep downstream `TASK-FT013-003` focused on persistence/UI integration tests proving disabled districts/spots are hidden from normal FT-004 user flows and cannot bypass these command guards.
