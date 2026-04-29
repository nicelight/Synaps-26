---
description: Repeat adversarial semantic/security verification report for TASK-FT009-002 after semantic-fix.
status: final
---
# TASK-FT009-002 Red Verification R2 Report

## Semantic Verdict
- semantic-pass

## Scope Checked
- Prior red report: `.tasks/TASK-FT009-002/TASK-FT009-002-S-RED-VERIFY-final-report-code-01.md`.
- Semantic-fix report: `.tasks/TASK-FT009-002/TASK-FT009-002-S-SEMANTIC-FIX-final-report-code-01.md`.
- Specs/contracts: FT-009, EP-004, REQ-014/REQ-021, `security-and-platform` `family.*` EventPayloadSpec, `mutation-contract`, `data-model-contract`.
- Code/tests/migration: `family-foundation` domain/application/events, migration `0007_family_foundation`, family domain/application/EventPayloadSpec tests, migration smoke tests, DB verification smoke.

## Findings
- No blocking semantic/security findings found in the semantic-fix scope.

## Red-Fail Regression Checks
- Active-only elder leave trigger: PASS. Domain blocks only `activeElder.state === "active"`; migration trigger checks `family_elders.state = 'active'`, so removed elder history no longer blocks `leave_requested` persistence while active elders remain protected.
- Unique active/leaving membership: PASS. Migration adds `family_members_one_current_per_character_uidx` on `character_id` for states `active` and `leave_requested`, matching the current-family invariant and preventing duplicate active/leaving rows across families.
- Unique pending invite: PASS. Migration adds `family_invites_one_pending_per_family_character_uidx` on `(family_id, invited_character_id)` where `state = 'pending'`, closing duplicate pending invite races for the task scope.
- Distinct reject/expire events: PASS. Application emits `family.invite_rejected` and `family.invite_expired`; `security-and-platform` EventPayloadSpec includes both event types; contract tests cover both safe payloads.

## Security / Contract Checks
- Idempotency: PASS. Membership commands keep actor + operation type + `operation_id` scoping and stable request hashes; no mutable server-derived eligibility state was added to fingerprints.
- Event payload privacy: PASS. `family.*` payloads remain allowlisted and recursively reject forbidden location/auth/private fields; no exact location proof, Telegram/auth data, account ids or unrelated private member data is emitted.
- Topic authorization: PASS for current scope. Family topics require active membership; invite self-topic delivery is limited to the invited character.
- Governance scope: PASS. No governance vote/council behavior, congress, admin, UI or broad shared extraction was added.

## Operational / Data Consistency
- DB verification exercises active elder leave rejection, removed elder leave persistence, duplicate active membership rejection and duplicate pending invite rejection on configured PostgreSQL/PostGIS.
- Migration smoke tests assert trigger filtering and partial unique indexes, reducing the prior unit-test-only blind spot.

## Evidence
- `npm run typecheck`: PASS.
- `npm run lint`: PASS.
- `npm test`: PASS.
- `npm run db:verify`: PASS.

## Residual Risks
- `family.invite_expired` currently uses the invited character as the default idempotency actor when no actor is provided. This is acceptable for the current command wrapper/test scope, but a future background expiry worker should define an explicit system/worker idempotency actor before implementation.
- Terminal invite rows still rely on application commands to set `responded_at`; this is not a current blocking issue because the requested fix scope was pending uniqueness and distinct lifecycle events, but future repository implementation should preserve that lifecycle invariant.

## Counterproposal / Escalation Path
- No immediate follow-up is required for TASK-FT009-002.
- Track any future background invite-expiry worker under its own task with explicit system actor/idempotency and persistence lifecycle checks.
