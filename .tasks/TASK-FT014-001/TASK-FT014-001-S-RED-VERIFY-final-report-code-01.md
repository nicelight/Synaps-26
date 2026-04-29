---
description: Adversarial semantic verification report for TASK-FT014-001 Mini-Game Foundation Models.
status: final
---
# TASK-FT014-001 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-fail.

## Top Substance Risks
- Domain constructors for `MiniGameRoom`, `MiniGameParticipant` and `MiniGameSession` return spread input objects at `backend/src/slices/local-minigame-foundation/domain/mini-game-foundation.ts:101`, `:111` and `:126`.
- Because runtime callers can pass extra properties, these foundation models can carry forbidden fields such as `reward`, `resource`, `inventory`, `dataset`, `score` or gameplay result fields even though FT-014 and REQ-019 require foundation-only models without full gameplay, rewards or datasets.
- Existing leakage tests only inspect clean fixture inputs, so they prove no intentional fields were declared, but do not prove the boundary strips or rejects extra forbidden fields.

## Cross-Boundary Impact
- No direct cross-slice mutation was found.
- DB migration `0006_local_minigame_foundation` names owning slice `local-minigame-foundation` and references `characters` and optional `spots` by id only; no display/verified coordinates or geo ownership logic were added.
- The issue is inside the owning slice domain boundary, not in geo/location ownership or persistence ownership.

## Architectural Concerns
- The implementation stays in the intended slice and layers, but the spread-return pattern weakens the domain model boundary by preserving unknown runtime fields.
- This can create false confidence for later application/presentation work because the exported constructors appear to validate the model while still allowing over-scope data to ride along.

## State/Data Consistency Concerns
- Room/session/participant state labels align with the baseline state-machine scope for foundation records.
- Participant/session invariants are intentionally minimal for this task; no lifecycle command behavior was implemented early.
- Migration tables do not store gameplay, reward, resource, inventory, dataset, display-location, verified-location, latitude or longitude columns.

## Operational Concerns
- No outbox/SSE events, lifecycle commands, auth/session wiring, external services or operational retries were introduced.
- No migration ownership break was found beyond normal FK references to already-owned `characters`/`spots` tables.

## Hidden Assumptions
- The implementation assumes TypeScript interface shape is enough to prevent extra model fields. This is not true for runtime JS callers, deserialized data, broad object spreads or future DTO mapping.
- The current tests assume valid clean input objects and therefore miss the most relevant adversarial leakage path.

## How This Could Still Be Wrong
- If all constructors are treated as internal-only and every future caller uses strict DTO validation before construction, the immediate runtime leak may not manifest. That assumption is not documented in the domain boundary and is fragile for exported functions.

## Counterproposal / Escalation Path
- Fix before closing the task: return explicit whitelisted object literals from `createMiniGameRoom`, `createMiniGameParticipant` and `createMiniGameSession`, matching `createMiniGameDefinition`.
- Add tests that pass extra forbidden properties into each constructor and assert returned models do not expose those properties, or explicitly reject unknown fields if that is the intended domain policy.
