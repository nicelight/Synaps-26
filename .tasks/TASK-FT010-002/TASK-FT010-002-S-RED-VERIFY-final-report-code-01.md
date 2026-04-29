---
description: Adversarial frontend/security verification report for TASK-FT010-002 Family Governance UI.
status: final
---
# TASK-FT010-002 Red Verification Report

## SEMANTIC_VERDICT
- pass.

## Scope Checked
- Explicit task scope: Family Governance UI only under `frontend/src/features/family-governance/**` plus e2e/static tests.
- Drift boundary: `.memory-bank/tasks/backlog-w2.md` still labels `TASK-FT010-002` as backend `Vote Commands And Audit`, but protocol/report artifacts state that this run did not implement backend/audit work.
- Backend baseline: `TASK-FT010-001` already covers family vote domain/application commands, idempotency, EventPayloadSpec safety and restore-elder semantic fix; this verification does not re-credit those as TASK-FT010-002 work.
- Specs/contracts: FT-010, EP-004, IMPL-FT-010, EndpointMap family governance rows, mutation/security/API contracts and state baseline.
- Runtime surface read-only: family-governance UI code/tests and related reports.

## Adversarial Checks
- Non-elder UI authority: PASS. `createFamilyGovernanceState` disables proposal/vote controls for non-elders, and `castFamilyGovernanceBallot` returns `FAMILY_BALLOT_ACTOR_NOT_ACTIVE_ELDER` before calling the injected client.
- Client-trust boundary: PASS for UI-only scope. The frontend uses caller-provided `currentCharacterIsElder` only as a UX guard; no backend trust decision was added. Server/domain authority remains a backend responsibility from TASK-FT010-001 and future endpoint wiring.
- Threshold copy: PASS. UI copy covers normal `4/5`, member removal `3/5`, elder removal `4/5`, and restore as unanimous among active elders.
- Incomplete council / restore semantics: PASS for UI. Normal proposals are disabled when council is incomplete; restore proposal is only enabled for elder + incomplete council + removed elder presence. Backend same-family removed-elder validation remains covered by TASK-FT010-001, not this UI.
- Terminal votes: PASS. `approved`, `rejected` and `blocked` votes render as visible history and are non-actionable.
- `operation_id`: PASS for cast ballot UI command. The injected client receives only `{ operation_id, choice }` for ballot mutation. Proposal UI declares `operation_id` requirement but does not implement a create-vote command in this UI-only task.
- Privacy/security leaks: PASS. Rendered state/HTML/CSS and command payload checks did not expose `verified_location`, raw coordinates, Telegram `initData`, session/access tokens, localStorage/session transport, direct geolocation, congress/admin/realtime data, or private account data. HTML output escapes user-provided copy.
- Scope creep: PASS. No congress UI, admin, auth/session, direct geolocation, realtime or backend runtime changes were found in TASK-FT010-002 surface.

## Top Substance Risks
- Task-card drift remains operationally risky: the scheduler card title/body for `TASK-FT010-002` still describes backend commands/audit while the completed work is UI-only. The execution note mitigates this by explicitly recording the drift, but future schedulers must not infer that backend audit/platform HTTP endpoint work was delivered by this task.
- `TASK-FT010-003` still exists as planned Governance UI while this task completed the UI scope. That is queue hygiene drift, not a runtime semantic failure, but it can cause duplicate work unless reconciled in a follow-up Memory Bank cleanup.

## Hidden Assumptions
- Backend command, idempotency, threshold, restore-target and EventPayloadSpec enforcement remains owned by TASK-FT010-001/future endpoint wiring; frontend checks are not a security boundary.
- `FamilyGovernanceVoteDto` is assumed to be a safe DTO assembled by authorized backend reads; the UI does not independently validate every member/elder relationship beyond display/UX gating.
- Create-vote UI action is only represented as view-model copy/contract, not as an executable client command.

## Cross-Boundary Impact
- No new shared abstractions or cross-slice calls were introduced.
- EndpointMap paths are referenced as UI contracts only; no API route or auth/session behavior was changed.
- Congress/admin/realtime contours were not expanded.

## Architectural Concerns
- Owning slice: `family-governance`.
- Owning contour: User / Telegram Mini App.
- Touched layers: frontend presentation/view-model and e2e/static tests only.
- `shared` extraction: not present and not justified.

## State/Data Consistency Concerns
- UI state matches the FT-010 state model for `open`, `approved`, `rejected`, `blocked`.
- The UI does not mutate durable state directly and sends no server-derived eligibility/read-model fields in the ballot command payload.

## Operational Concerns
- Targeted verification passed: `npm run build`; `node --test "tests/e2e/family-governance/family-governance-ui.test.mjs"`.
- No runtime report-driven code changes were made.

## How This Could Still Be Wrong
- If future integration treats `currentCharacterIsElder` or `eligible_elder_character_ids` from the client as authoritative, the security model would be wrong. Current code does not do that, but endpoint wiring must preserve server-side checks.
- If backlog drift is not cleaned up, a future agent could incorrectly skip backend HTTP/audit endpoint work or duplicate UI work under `TASK-FT010-003`.

## Counterproposal / Escalation
- No runtime fix is required for TASK-FT010-002.
- Follow-up Memory Bank cleanup should reconcile `TASK-FT010-002` backend/audit title/body and `TASK-FT010-003` planned UI card so the scheduler reflects actual completed UI scope and any remaining endpoint/audit work explicitly.
