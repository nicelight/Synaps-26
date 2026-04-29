---
description: Adversarial semantic/security verification report for TASK-FT009-001 Family Creation Domain.
status: final
---
# TASK-FT009-001 Red Verify Report

## SEMANTIC_VERDICT
- semantic-fail

## Findings
- HIGH: `createFamilyCommand` accepts `actorCharacterId` independently from the founder set (`backend/src/slices/family-foundation/application/create-family-command.ts:6-19`, `:52-79`). FT-009 requires all 5 founders to participate in the same creation attempt; User contour creation must not let an arbitrary authenticated character create a family for 5 other characters by supplying their evidence. There is no test for non-founder actor rejection (`tests/integration/family-foundation-application.test.mjs:31-85`).
- MEDIUM: Founder synchronization checks only `max(confirmedAt) - min(confirmedAt) <= 30 sec` (`backend/src/slices/family-foundation/domain/family-creation.ts:141-146`) and does not reject future confirmations or confirmations unrelated to the current `now`/JIT evidence. A forged set of confirmations from any time, or future `confirmedAt` values, can pass as long as the spread is <= 30 sec and `capturedAt` is fresh (`:160-182`). This weakens the W0/FT-009 requirement that all founders complete the same just-in-time creation attempt inside one current 30 sec window.
- MEDIUM: The migration allows `family_elders` rows that are not active members of the same family (`backend/src/db/migrations/0007_family_foundation.ts:34-45`). `FamilyElder` belongs to the `family-foundation` aggregate and governance reads council composition; without a same-family elder-member constraint or trigger, persisted state can drift into invalid council data before FT-010 consumes it.

## Hostile Checks That Passed
- Founder count is exactly `5`, not `3-5`, and the prompt/spec drift was handled in favor of normative FT-009/REQ-014 (`backend/src/slices/family-foundation/domain/family-creation.ts:3`, `:115-118`).
- Full mesh requires all 10 founder-pair edges (`backend/src/slices/family-foundation/domain/family-creation.ts:130-139`).
- Meet-in-one-place uses `verified_location`, freshness <= `10 sec`, accuracy <= `25 m`, non-suspicious/non-stale/non-denied state and pairwise <= `25 m` distance (`backend/src/slices/family-foundation/domain/family-creation.ts:141-183`).
- `family.created` payload excludes coordinates/location proof and is checked against the local EventPayloadSpec (`backend/src/slices/family-foundation/application/family-events.ts:13-74`).
- No governance, congress, admin or UI implementation scope creep was found in the changed family code.

## Hidden Assumptions
- The implementation assumes caller-provided `founders` already represent authenticated founder participation. That is not safe at the application boundary because `actorCharacterId` is the only actor identity carried by the command.
- The implementation assumes `confirmedAt` values are trustworthy and current. The domain currently validates date shape and spread, but not attempt anchoring.
- The migration assumes application code will always keep elders and members consistent. Later governance code will likely read persisted state, so the schema should protect this aggregate invariant or the spec should explicitly defer it with a guard task.

## Cross-Boundary Impact
- `friendship` is read-only and not mutated; no direct friendship boundary violation found.
- `map-presence` location evidence is used as input only; exact location is not emitted.
- `family-governance` can inherit invalid elder composition from persistence if the elder/member invariant is not enforced before FT-010.

## Counterproposal / Escalation Path
- Block closure as semantically complete until a follow-up patch adds non-founder actor rejection and tests.
- Anchor founder confirmations to the current attempt: reject future confirmations and require all `confirmedAt` values to fall within the active `[attempt_started_at, attempt_started_at + 30 sec]` or an equivalent current window tied to `now` and JIT evidence.
- Add a DB-level constraint/trigger, or an explicit pre-FT-010 task, ensuring active elders must also be active members of the same family.

## How This Could Still Be Wrong
- If a later endpoint will collect 5 signed founder confirmations and pass only pre-authorized records into this command, the actor/founder issue could be mitigated outside this code. No such endpoint/auth contract exists in the task scope or changed code, so the current application boundary remains unsafe.
