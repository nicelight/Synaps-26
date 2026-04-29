---
description: Adversarial semantic verification report for TASK-FT003-001 Status Topics And Presets.
status: final
---
# TASK-FT003-001 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: pass.

## Hostile Hypotheses Checked
- Invented status topics or presets outside spec/glossary: not found. Runtime catalog uses only `school`, `students`, `party`, `hobbies`, `mutual_help`, `philosophy` with titles `школа`, `студенты`, `тусовочка`, `увлечения`, `взаимопомощь`, `философия`; one initial preset per topic uses the approved topic title text.
- Ownership drift to onboarding: not found. Code lives under `backend/src/slices/status-selection/**`; migration declares `owningSlices: ["status-selection"]`; onboarding references were not expanded.
- Mutation endpoint or UI scope creep: not found. `/api/v1/characters/me/status`, custom status gate mutation, frontend status picker and map reflection were not implemented.
- Inactive preset semantics mismatch: not found for task scope. `GET /api/v1/status-topics` response filters inactive topics and inactive presets; `assertStatusPresetSelectable` rejects inactive presets before returning a selection result and does not mutate character state.
- Seed/migration data ownership issues: not found. `status_topics` and `status_presets` are introduced by the owning feature task and seeded through the status-selection slice export.
- DTO/API contract drift: not found. Route metadata is `GET /api/v1/status-topics` with `character` auth and `StatusTopicsResponse`; DTO exposes topic id/key/title and preset id/text without leaking `isActive` internals.

## Cross-Boundary Impact
- `map-presence`, onboarding and realtime/event surfaces are not changed.
- `CharacterSocialState`, `character.status_updated`, idempotency and `CUSTOM_STATUS_LOCKED` remain correctly deferred to `TASK-FT003-002`.

## Hidden Assumptions
- The task treats the initial preset copy as exactly the topic title, matching `FT-003` until a separate copy deck is approved.
- The selection helper validates preset activity from its preset list only; if later persistence can contain an active preset under an inactive topic, the mutation task should validate the joined active topic/preset pair.

## How This Could Still Be Wrong
- If product expects multiple richer preset texts now, the spec must be updated first; current implementation intentionally follows the MVP seed contract instead of inventing copy.
- If future status mutation reads presets directly from DB, it must preserve the same active-only semantics and reject hidden/inactive catalog entries before character mutation.

## Escalation Path
- No blocking semantic issue. Carry the active topic/preset joined validation watch item into `TASK-FT003-002` when the mutation endpoint is implemented.
