---
description: FT-001 Account and Character onboarding through Telegram Mini App.
status: draft
epic: EP-001
source_of_truth:
  - doc/PRD.md
  - doc/GLOSSARY.md
  - doc/EndpointMap.md
---
# FT-001 Account And Character Onboarding

## Use Cases
- User authenticates through Telegram and receives a session.
- New user creates a Character separate from Account.
- User completes nickname/profile, gender, avatar, geo consent and starting status.

## Acceptance Criteria
- Without geo consent, onboarding is not completed.
- Without starting status, normal product use is blocked.
- Normal user can choose only `male` or `female`; `bot` is admin/system only.
- Nickname and gender are user-editable only during the first day.
- Missing uploaded avatar falls back to preset avatar by gender.
- New character receives `main_skill_set = wanderer`, `current_skill_set = wanderer`, `skill_set_choice_state = provisional`.
- Starting status is required for onboarding completion, but ongoing status update rules are owned by `status-selection`.
- `/auth/telegram` uses the `TASK-W0-010` HTTP-only `Secure; SameSite=None` cookie-session default; target Telegram WebView round-trip evidence remains deployment readiness evidence, not an implementation blocker.

## Edge Cases & Failure Modes
- Telegram username is absent: fallback nickname is generated.
- Nickname resembles code/path/HTML/SQL/markdown: reject.
- Geo consent denied: show SVG animation of the Earth moving away, then text `без геолокации на этой планете не прожить и дня`; user remains outside completed onboarding.

## Verification Targets
- Endpoint map: `/auth/telegram`, `/me`, `/onboarding/state`, `/characters/me/profile`, `/characters/me/geo-consent`.
- Events: `account.authenticated`, `character.created`, `character.profile_updated`.

## Test Strategy Pointers
- Unit tests for nickname and gender locks.
- Integration tests for account/character creation and geo consent.
- Integration tests for initial `wanderer/provisional` skill state.
- E2E test for required onboarding path.
