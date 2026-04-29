---
description: Adversarial semantic/security verification report for TASK-FT006-001 Whisper Domain Rules.
status: final
---
# TASK-FT006-001 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass.

## Scope Checked
- Owning slice: `whisper-chat`.
- Owning contour: User contour; moderator case access remains out of this task.
- Touched layers reviewed: domain/application exports and tests; no runtime code was changed during red verification.
- Specs/contracts checked: REQ-010, FT-006, FT-005 glade rules, FT-002 map-presence exact-location rules, EP-002, architecture/slice boundaries, security/data/API/mutation contracts and state-machine baseline.

## Hostile Hypotheses Checked
- Whisper proximity wrong: not found. `decideWhisperStart()` requires exact-action evidence for both participants and uses the shared `gladeRadiusMeters` of `50 m`.
- Display/stale/suspicious evidence accepted: not found for system-shaped evidence. `exactLocationFromEvidence()` rejects `display`, non-`clean`, missing `canAuthorizeExactActions`, and malformed exact evidence before distance is calculated.
- One-active-whisper invariant incomplete: not found for this domain/application task. `startWhisper()` checks active whisper repository state for both requester and target before creating the summary; `WHISPER_ALREADY_ACTIVE` is stable.
- Participant-only content boundary leak: not found. `canAccessWhisperContent()` grants only the two participant character ids; no endpoint, SSE, outbox or message store was added.
- Public glade chat combination rule wrong: not found. Both requester and target are checked through the public glade participation boundary and blocked with `WHISPER_PUBLIC_GLADE_CHAT_ACTIVE`.
- Stable error mismatch: not found. Existing active whisper maps to `WHISPER_ALREADY_ACTIVE`; target/proximity/evidence failures map to `WHISPER_TARGET_NOT_IN_GLADE`.
- Scope creep into messaging/moderation/UI: not found. The task did not implement messages, UI, moderator case access, persistence endpoint or DB migration.
- Privacy leaks: no direct leak found. No normal-user DTO, map payload, outbox/SSE payload or admin surface was introduced; raw `verified_location` is used only as server-side evidence input.

## Residual Assumptions
- `GladeLocationEvidence.canAuthorizeExactActions` remains a trusted map-presence boundary decision; whisper does not recompute freshness/accuracy from timestamps.
- Future persistence must enforce the one-active-whisper invariant transactionally or with a unique/locking strategy; current code is a pure application contract and cannot prevent races by itself.
- `StartWhisperResult.distanceMeters` is internal evidence and should not be exposed in future user DTOs/outbox/SSE unless explicitly allowlisted.
- `isParticipatingInPublicGladeChat()` must mean active public glade chat participation, not merely retained read access, when future repositories are implemented.

## Evidence
- `npm run build`: PASS.
- Focused test command: `node --test tests/unit/whisper-chat-domain.test.mjs tests/integration/whisper-chat-application.test.mjs tests/unit/glade-chat-domain.test.mjs tests/integration/glade-chat-access-query.test.mjs tests/unit/map-presence-domain.test.mjs`: PASS, `31` tests.
- Reviewed implementation files: `backend/src/slices/whisper-chat/domain/whisper-rules.ts`, `backend/src/slices/whisper-chat/application/start-whisper.ts`, `backend/src/slices/glade-chat/domain/glade-visibility.ts`, `backend/src/slices/map-presence/domain/location-decision.ts`.

## How This Could Still Be Wrong
- A future adapter could fabricate `clean` exact evidence with `canAuthorizeExactActions: true`; integration must construct this only from server-side map-presence decisions.
- A future persistence implementation could race two concurrent starts unless it enforces the invariant at storage/transaction boundary.
- A future endpoint could accidentally expose `distanceMeters` or raw evidence if DTO redaction is not explicitly tested.

## Counterproposal / Escalation
- No blocking semantic/security issue found for `TASK-FT006-001`.
- Carry residual assumptions into `TASK-FT006-002`/persistence work: transactional active-whisper guard, DTO redaction, no distance/evidence exposure, and repository semantics for active public glade participation.
