---
description: Adversarial semantic verification report for TASK-FT005-001 Glade Visibility And Participants.
status: final
---
# TASK-FT005-001 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass.

## Scope Checked
- Owning slice: `glade-chat`.
- Owning contour: User contour.
- Touched layers: domain/application exports and tests; no runtime code was changed during red verification.
- Specs/contracts checked: REQ-009, FT-005, EP-002, architecture/slice boundaries, security/data/API contracts, state-machine baseline, map-presence location contracts.

## Hostile Hypotheses Checked
- Wrong location type for `50 m` glade: not found. `activeParticipantGladeCenters` and `canReadGladeChat` derive centers only from active participants with exact evidence; `display` evidence is rejected.
- Display location accepted: not found. `exactLocationFromEvidence` returns `null` for `evidenceKind: "display"`; unit and integration tests cover this.
- Stale/suspicious evidence accepted: not found for system-shaped evidence. Non-clean `locationState`, missing exact authorization and display-only evidence are rejected; map-presence `canAuthorizeExactAction` owns freshness/accuracy policy.
- Participant retained access too broad/narrow: not found for FT-005 intent. Active participants read directly; left participants retain read access as specified; removed participants require retained access.
- Leader/guard assignment mismatch: not found. `joinedOrder === 0` maps to leader, `1..5` to guards and later participants to members.
- Visibility around active participants wrong: not found. Left/removed participants do not expand glade visibility; nonparticipants must be inside an active participant glade.
- Scope creep into messaging/admin search/UI: not found. No message storage, lifecycle, persistence, endpoint, admin search or UI implementation was added.
- Privacy leaks: not found. No response DTO/SSE/outbox/admin surface is introduced; no raw `verified_location` exposure to normal clients is added.

## Residual Assumptions
- `GladeLocationEvidence.canAuthorizeExactActions` is a pre-authorized decision input from `map-presence`; this task does not recompute freshness inside `glade-chat`.
- Future persistence/query wiring must ensure repository data cannot fabricate inconsistent evidence such as `locationState: "clean"` with stale timestamps and `canAuthorizeExactActions: true`.
- Future participant aggregate/persistence tasks should enforce unique participant ordering and a single initiator/leader; current code validates the role mapping, not full persisted aggregate integrity.

## Evidence
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm run test:unit`: PASS, including glade-domain and map-presence location policy tests.
- `npm run test:integration`: PASS, including glade access query and map privacy/event contract tests.

## How This Could Still Be Wrong
- If a future repository adapter passes untrusted or stale exact evidence as already authorized, `glade-chat` will trust that boundary decision.
- If a future chat aggregate accepts duplicate `joinedOrder` values, role uniqueness could drift even though per-participant assignment is correct.

## Counterproposal / Escalation
- No blocking semantic issue found for `TASK-FT005-001`.
- Add follow-up checks in the persistence task only if/when `GladeChatParticipant` storage is introduced: evidence provenance, freshness-derived authorization and unique participant order constraints.
