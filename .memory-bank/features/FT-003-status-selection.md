---
description: FT-003 Status selection and custom status unlock rules.
status: draft
epic: EP-001
source_of_truth:
  - doc/PRD.md
  - doc/GLOSSARY.md
---
# FT-003 Status Selection

## Use Cases
- User selects a preset status during onboarding or later.
- User sees a custom status field.
- User saves custom status only after family membership or `7` friends.

## Acceptance Criteria
- Status topics include `школа`, `студенты`, `тусовочка`, `увлечения`, `взаимопомощь`, `философия`.
- User without family and without `7` friends cannot save custom status.
- Successful status change is reflected on the map.

## MVP Seed Contract
- `status-selection` owns `StatusTopic` and `StatusPreset` seed vocabulary.
- Initial MVP topic keys are `school`, `students`, `party`, `hobbies`, `mutual_help`, `philosophy` mapped respectively to `школа`, `студенты`, `тусовочка`, `увлечения`, `взаимопомощь`, `философия`.
- Until a separate copy deck is approved, the initial active preset text for each topic equals the topic title.
- `/api/v1/status-topics` returns active topics with active presets only.
- Selecting an inactive preset MUST be rejected before any character status mutation.

## Edge Cases & Failure Modes
- Custom status field is visible but locked: UI explains unlock condition.
- Inactive preset status cannot be selected.

## Verification Targets
- Endpoint map: `/status-topics`, `/characters/me/status`.
- Error: `CUSTOM_STATUS_LOCKED`.

## Test Strategy Pointers
- Unit tests for custom status gate.
- E2E tests for preset selection and locked custom status.
