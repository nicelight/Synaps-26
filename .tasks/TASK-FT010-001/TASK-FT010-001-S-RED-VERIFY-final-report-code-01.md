---
description: Adversarial semantic/security verification report for TASK-FT010-001 Family Vote Domain.
status: final
---
# TASK-FT010-001 Red Verification Report

## SEMANTIC_VERDICT
- semantic-fail.

## Top Finding
- `backend/src/slices/family-governance/domain/family-vote.ts:78-106` allows `restore_elder` votes for any opaque `targetCharacterId` whenever the council is incomplete. It does not prove that the target is the missing/removed elder of the same family, is an active family member eligible to return to council, or is not already an active elder. This violates FT-010's intent that an incomplete council blocks decisions until the fifth elder is restored unanimously, and can produce approved restoration history for the wrong character.

## Adversarial Checks
- Thresholds: normal `4 of 5`, member removal `3 of 5`, elder removal `4 of 5`, and unanimous remaining active elders for restoration are implemented correctly for the covered happy paths.
- Council blocking: non-restoration decisions become `blocked` when active council count is not `5`; ballots on blocked votes are rejected.
- Proposer/voter authority: active member plus active elder is required for proposal and ballot in the domain/application inputs.
- Self-proposal: self-removal as elder is blocked, but restoration target validation is incomplete.
- Duplicate ballots/idempotency: same actor duplicate ballot is blocked; same `operation_id` replays; different payload under same key mismatches.
- Terminal votes: domain rejects ballots unless vote state is `open`.
- Event payloads: `family.vote_*` drafts use allowlisted fields and contract-level forbidden-field recursion; no obvious location/auth/private-data leak found.
- DB constraints: migration has basic state/type/target/unique-ballot constraints, but does not enforce target restoration eligibility, eligible elder membership, or terminal-state ballot prevention at DB level. Application/domain currently owns those rules, but the restoration gap remains uncovered.
- Scope creep: no congress/admin/UI runtime scope creep found in changed code.

## Hidden Assumptions
- The application caller is expected to supply truthful `actorMember`, `actorElder`, `familyMembers`, and `familyElders` records from family-foundation read models.
- Future command/persistence work would apply approved `restore_elder` votes to council state. With the current domain gap, that future step could restore the wrong target or record misleading auditable history.

## Evidence
- Read: AGENTS, red-verify command, TASK protocol files, TASK reports, FT-010, FT-009, EP-004, security/mutation/data contracts, EventPayloadSpec rows, state baseline, changed governance domain/application/events/migration/tests.
- Ran: `npm test -- --test-name-pattern "family governance|family"`; due npm argument forwarding this executed the project test layers and passed (`unit` 82, `integration` 116, `e2e` 34, plus harness smoke 10). The pass does not cover invalid `restore_elder` targets.

## Counterproposal
- Add a domain invariant for `restore_elder`: target must be a family elder record in `removed` state for the same family, must not be in the active elder set, and should be an active family member unless the approved family-foundation contract explicitly says restoration also reactivates membership.
- Add unit/integration tests for restoration attempts targeting an active elder, a non-elder member, a member from another family, and an unknown character.
- Consider DB-level persistence guard or repository check before inserting/applying restoration votes in the follow-up persistence/audit task.
