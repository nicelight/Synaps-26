---
description: Adversarial security and semantic verification report for TASK-FT013-001.
status: final
---
# TASK-FT013-001 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-fail
- Reason: admin geo disable semantics are wrong by substance. `disable` commands for districts/spots can accept and emit active state instead of enforcing disabled state, so FT-013 disable endpoints can leave zones enabled and visible to downstream FT-004/user flows.

## Reviewed Surface
- Specs/contracts: `FT-013-admin-geo-and-roles.md`, `IMPL-FT-013.md`, `FT-004-geo-zones-and-spots.md`, `FT-012-moderation-and-safety.md`, `security-and-platform.md`, `api-contract.md`, `mutation-contract.md`, `data-model-contract.md`, `doc/ARCHITECTURE.md`.
- Prior reports: FT-004 red-verification reports, FT-012 red-verification reports, `.protocols/TASK-FT013-001/*`, `.tasks/TASK-FT013-001/TASK-FT013-001-S-IMPL-final-report-code-01.md`.
- Code/tests: `backend/src/slices/admin-geo-and-roles/**`, `backend/src/platform/rbac/session-rbac.ts`, `backend/src/platform/outbox/event-payload-contract.ts`, `backend/src/slices/geo-zones-and-spots/domain/geo-zone-validation.ts`, `tests/admin/admin-geo-and-roles.test.mjs`.

## Blocking Finding
- `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:197-216`, `219-239`, `280-343`: `mutation: "disable"` for district/spot does not force `state: "disabled"` or require `disabled_at` independently of client body. The code validates `command.request.state` as-is and builds response/outbox/audit from that same state. A disable request with `state: "active"` passes FT-004 validation because active zones must not have `disabled_at`, then returns/emits an active zone.
- For spot disable, this is worse: `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:321-333` emits `spot.disabled` while payload `state` may still be `active`. This creates an internally contradictory event that can mislead downstream consumers and future persistence/UI wiring.
- For district disable, `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts:288-300` emits `district.updated` and `geo_zone.updated` with whatever client state was supplied. A disable endpoint can therefore perform an active update instead of a disable.

## Why This Is Semantic-Fail
- FT-013 requires admin create/update/disable districts and spots, not an endpoint whose disable behavior depends on a client remembering to send `state: "disabled"`.
- FT-004 says disabled zones do not participate in normal user flows. A disable operation that can leave `state: "active"` violates the cross-feature contract and can keep disabled/non-MVP geo objects observable once persistence/read models are wired.
- The implementation is disciplined on surface checks: RBAC, operation_id, audit/outbox drafts and FT-004 validators exist. The substance is still wrong because the operation intent is not part of the domain invariant being validated.

## Hostile Checks
- Forged session roles: no direct runtime route wiring was added; pure handlers accept a `SessionRbacContext` parameter that must be supplied by trusted auth/session middleware. This remains an integration assumption, not a proven current bypass in this task surface.
- Moderator escalation: `moderator` lacks `admin.role.update`, and tests cover moderator denial. No direct moderator-to-admin appointment path was found in current code.
- Role actor/target confusion: idempotency hash includes target `accountId`; audit target uses `account:${command.accountId}`. No actor/target swap was found.
- Role idempotency mutable-state flaw: hash uses normalized request role intent plus target account, not current revision or mutable eligibility state. `JSON.stringify` ordering remains a known generic strictness caveat, not a semantic break here.
- Unsafe `account.roles_updated` payload: outbox payload uses allowlisted `account_id`, role/permission labels and timestamps; global recursive forbidden-field checks are applied. Audit payload contains role labels but no session secrets or auth payloads.
- Missing audit: role updates and district/spot geo mutation drafts include audit drafts. City mutation has audit but no outbox; this is a residual concern for later city persistence, but the blocking issue is district/spot disable semantics.
- Geo validation bypass: district/spot create/update paths call FT-004 validators. The bypass is not geometry validation absence; it is that `disable` intent is not represented as a disabled state before validation.
- Broad chat/admin search creep: no `/admin/chat-search` or broad content search implementation was added.
- Error leaks: presentation maps known errors to stable envelopes with empty `details`; no stack/secret leak found in reviewed handlers.

## Cross-Boundary Impact
- Owning slice remains `admin-geo-and-roles`, but it is failing to preserve the geo-domain state contract owned by `geo-zones-and-spots`.
- Downstream `geo-zones-and-spots` user queries rely on active/disabled state to hide disabled zones. If admin disable writes or emits active state, user-facing map semantics can be wrong without any user-query bug.

## State/Data Consistency Concerns
- Outbox/audit/response can disagree with operation intent: `spot.disabled` may carry `state: "active"`.
- Future DB persistence could store active rows from disable endpoints because the application result currently treats client state as authoritative.
- Tests only cover create spot and invalid district geometry; they do not assert disable endpoint state forcing or disabled_at requirements.

## Operational Concerns
- Current gates can pass while the endpoint is semantically wrong because the tests validate infrastructure mechanics, not disable behavior.
- If this foundation is used by `TASK-FT013-003`, the UI/persistence task may inherit a dangerous contract where clients must know the hidden disable-state rule.

## How This Could Still Be Wrong
- If later composition always rewrites disable requests to `state: "disabled"` before calling these commands, production behavior could avoid this bug. That would still leave the application contract unsafe and contradicted by tests absent from this task.

## Counterproposal / Escalation Path
- Fix before downstream geo UI/persistence work: for district/spot disable commands, derive `state: "disabled"` from `mutation === "disable"`, require/provide `disabled_at`, and reject active state on disable.
- Add adversarial tests for `disableDistrict` and `disableSpot`: active-state disable must fail or be coerced consistently to disabled; emitted outbox/audit/response must all show disabled state.
- Re-run `npm run lint`, `npm run typecheck`, `npm test` after the fix, then repeat red-verification.
