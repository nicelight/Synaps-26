---
description: Adversarial security and semantic verification report for TASK-FT013-002.
status: final
---
# TASK-FT013-002 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass
- Reason: no proven semantic break was found in the admin character special-field implementation. The reviewed backend path keeps `bot` gender and `enlightened` mutations behind backend RBAC, uses actor-scoped `operation_id`, creates audit drafts, avoids broad chat/admin search, and keeps public character DTOs from exposing `enlightened` or raw `bot` gender.

## Reviewed Surface
- Specs/contracts: `FT-013-admin-geo-and-roles.md`, `EP-005-operations-realtime-extensions.md`, `requirements.md`, `doc/ARCHITECTURE.md`, `doc/EndpointMap.md`, `security-and-platform.md`, `api-contract.md`, `mutation-contract.md`, `data-model-contract.md`.
- Task artifacts: `.protocols/TASK-FT013-002/*`, `.tasks/TASK-FT013-002/TASK-FT013-002-S-IMPL-final-report-code-01.md`.
- Prior related red reports: `.tasks/TASK-FT013-001/TASK-FT013-001-S-RED-VERIFY-final-report-code-01.md`, `.tasks/TASK-FT013-001/TASK-FT013-001-S-REDFIX-final-report-code-01.md`, `.tasks/TASK-FT013-001/TASK-FT013-001-S-RED-VERIFY-R2-final-report-code-01.md`.
- Code/tests: `backend/src/slices/admin-geo-and-roles/application/admin-commands.ts`, `backend/src/slices/admin-geo-and-roles/application/admin-events.ts`, `backend/src/slices/admin-geo-and-roles/presentation/admin-routes.ts`, `backend/src/platform/rbac/session-rbac.ts`, `backend/src/platform/outbox/event-payload-contract.ts`, `backend/src/slices/account-and-character-onboarding/domain/onboarding.ts`, `frontend-admin/src/features/characters/index.ts`, `tests/admin/admin-geo-and-roles.test.mjs`.

## Hostile Checks
- Normal user/moderator special-field mutation: pass. `adminUpdateCharacterGenderCommand` and `adminSetCharacterEnlightenedCommand` require `admin.character.mutate`; `hasPermission` grants it only to `admin` and `super_admin`, not `user`, `moderator`, `geo_admin` or `role_admin`.
- `bot` gender gate: pass for this admin path. The command calls `assertGenderAllowed(gender, true)` only after backend admin RBAC succeeds; ordinary user/moderator handler coverage returns `ADMIN_ONLY`.
- `enlightened` mutation gate: pass. Same backend permission boundary as gender; no frontend-only role trust was found.
- Actor/target confusion: pass. Idempotency key is actor account + operation type + `operation_id`; request hash includes target `characterId`; audit `actorAccountId` and `targetRef` are distinct.
- `operation_id` mismatch: pass by shared `executeIdempotent` behavior. Character mutations use target+request in request hash, so same actor/operation id with a changed target or changed payload fails with `IDEMPOTENCY_MISMATCH`.
- Audit: pass. Gender and enlightened mutations emit `admin.character.gender_updated` and `admin.character.enlightened_updated` audit drafts with actor, target and minimal payload.
- Outbox sensitive-field leakage: pass for current contract. Drafts are checked by the outbox contract and do not include raw auth/session/location/chat fields. `gender` and `enlightened` are allowlisted in the local character event contracts and are not broadcast through a public topic in this implementation.
- Public DTO exposure: pass. `toPublicCharacterProfileResponse` omits `enlightened` and maps `bot` to `system`.
- Broad chat/admin search creep: pass. No `/admin/chat-search` runtime or frontend route was added by this task.
- Unsafe errors: pass. Presentation handlers return stable envelope codes with empty `details`; unexpected errors are mapped to generic `ADMIN_REQUEST_INVALID`.

## Cross-Boundary Impact
- Owning slice remains `admin-geo-and-roles`; touched layers are application/presentation plus a minimal Web Admin contract and platform RBAC permission extension.
- The implementation reuses onboarding gender validation for `bot` semantics and platform RBAC/outbox primitives without moving business rules into `shared`.
- No moderation chat access, geo scope expansion or persistence migration was introduced.

## State/Data Consistency Concerns
- No direct state persistence was introduced, so same-transaction DB state + operation log + outbox remains a downstream integration requirement.
- Current command result, audit draft and outbox draft agree on target character id, revision and mutation value.

## Operational Concerns
- Focused test evidence passed: `node --test tests/admin/admin-geo-and-roles.test.mjs`.
- Full build/lint/typecheck/npm test evidence already exists in `.protocols/TASK-FT013-002/verification.md`; this pass did not rerun all gates because runtime code was not changed.

## Residual Risks / Hidden Assumptions
- `AdminUpdateCharacterGenderRequest` includes optional `public_nickname` and forwards it into `character.profile_updated` outbox payload. This is not a current semantic fail because the field is allowlisted and not public-broadcast here, but it is a hardening candidate: a gender-only endpoint should avoid accepting unrelated profile fields unless route validation and persistence semantics explicitly require them.
- The pure handlers trust that surrounding auth/session middleware supplies `SessionRbacContext`. Forged-context prevention belongs to integration wiring outside this task surface.
- Existing onboarding application code has an `actorCanSetSystemGender` internal flag; this red pass did not prove an external onboarding route can set it. Keep future user-contour route wiring from accepting that flag from client DTOs.

## How This Could Still Be Wrong
- A future persistence/SSE adapter could expose internal character outbox payloads to public topics instead of the intended self/admin-authorized topics.
- A future HTTP framework binding could fail to reject unknown request fields, making the `public_nickname` hardening risk more visible.
- A future frontend-admin implementation could add client-side role checks and accidentally treat them as authorization; backend RBAC must remain authoritative.

## Counterproposal / Escalation Path
- No blocker for `TASK-FT013-002` closure.
- Recommended follow-up hardening: remove `public_nickname` from `AdminUpdateCharacterGenderRequest`/`character.profile_updated` draft for this endpoint, or document why a gender mutation is allowed to carry nickname context.
- Downstream tasks that persist or publish these events should add contract tests proving `character.enlightened_updated` and `bot` gender never reach public character DTOs, public map DTOs or unauthorised SSE topics.
