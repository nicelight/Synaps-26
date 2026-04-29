---
description: Adversarial semantic and security verification report for TASK-FT012-002.
status: final
---
# TASK-FT012-002 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass
- No disciplined-but-wrong implementation was found for block graph direction, removed-block handling, shared-conversation exception, backend map authority, self-block protection, location/status leakage or case/admin scope creep.

## Reviewed Surface
- Specs/contracts: `FT-012-moderation-and-safety.md`, `FT-002-map-presence.md`, `EP-005-operations-realtime-extensions.md`, `security-and-platform.md`, `data-model-contract.md`, `mutation-contract.md`, `IMPL-FT-012.md`, `backlog-w3.md`.
- Protocols/artifacts: `.protocols/TASK-FT012-002/*`, `.tasks/TASK-FT012-002/TASK-FT012-002-S-IMPL-final-report-code-01.md`.
- Prior dependency evidence: `TASK-FT012-001` implementation and red-verification reports, including R2 pass after report-context grant scope fix.
- Code/tests: `backend/src/slices/moderation-and-safety/**`, `backend/src/slices/map-presence/**`, targeted moderation/map tests and event contract tests.

## Hostile Checks
- Block direction: `decideCharacterBlockVisibility` distinguishes `isBlockedByViewer` from `hasBlockedViewer`; map-presence hides either active edge unless the server-supplied shared-conversation exception applies.
- Removed block: only `state === "active"` participates in the block graph; removed records do not keep candidates hidden.
- Shared conversation exception: the exception is an explicit backend hook/fact, not a frontend request field, and map-presence does not infer or widen it from client input.
- Backend authority: `/map/characters` accepts an authenticated server-side viewer context and repository candidates; normal query params cannot set `visibility`, block flags, `displayLocation` or `verifiedLocation`.
- Self-block and actor/target confusion: block/unblock actor comes from authenticated character context, target comes from `blocked_character_id`, and self-block/unblock self are rejected in domain plus DB check.
- Hidden candidate leakage: filtered candidates are removed before DTO mapping; visible marker DTOs expose redacted `display_location` with minimum `50 m` precision and omit `verifiedLocation`/accuracy/source.
- Admin/case grant creep: no new staff content retrieval, broad chat search, break-glass UI or case grant widening was introduced by this task; prior overbroad grant issue from `TASK-FT012-001` is resolved by R2 evidence.

## Findings
- No blocking findings.
- Non-blocking coverage note: current task-specific regression coverage checks `isBlockedByViewer` with shared exception and existing map tests check `hasBlockedViewer` hiding. A future strengthening test could cover `hasBlockedViewer + sharesConversationWithViewer` explicitly if product clarifies whether the shared-conversation exception must be symmetric or blocker-only.

## Cross-Boundary Impact
- Owning slice remains `moderation-and-safety`; map-presence consumes primitive visibility hooks and does not own block business rules.
- No shared business abstraction was added.
- The map-presence boundary remains consistent with the security contract: server intersects viewport, visibility, block graph and privacy policy before delivery.

## State/Data Consistency
- Active and removed block states align with `character_blocks` constraints and retention semantics.
- Block/unblock events remain scoped to the blocker self topic and contain only allowlisted block metadata.
- No migration or persistence change in `TASK-FT012-002`; dependency DB safeguards from `TASK-FT012-001` remain relevant and passed prior red verification.

## Operational Concerns
- PASS: `npm run build`
- PASS: `node --test tests/unit/moderation-domain.test.mjs tests/integration/map-presence-application.test.mjs tests/integration/moderation-application.test.mjs tests/integration/contracts/events/moderation-events-contract.test.mjs`
- PASS: `node --test tests/integration/map-presence/viewport-character-query.test.mjs`

## How This Could Still Be Wrong
- If future repository/SQL code computes `sharesConversationWithViewer` from stale, deleted or non-participant conversations, the current application boundary would trust an overbroad server fact. That would be a future integration bug, not found in this task's current runtime surface.
- If product policy later decides the shared-conversation map exception is blocker-only rather than symmetric across any active block edge, `decideCharacterBlockVisibility` should split exception semantics by edge direction.

## Counterproposal / Escalation
- No escalation required for `TASK-FT012-002`.
- For the next map/block integration task that adds real repository-backed block graph joins, add adversarial tests for stale conversation membership, removed conversations, reciprocal block direction, and frontend inability to forge visibility hooks.
