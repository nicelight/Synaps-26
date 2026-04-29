---
description: Handoff for TASK-W0-007 Telegram notification matrix spec.
status: active
---
# TASK-W0-007 Handoff

## Result
- `TASK-W0-007` completed and verified PASS.
- Backlog status moved to `done`.

## Changed Specs
- FT-015 now contains the MVP notification matrix.
- Security/platform contract now defines approved categories, payload allowlists, rate limits, opt-out behavior and forbidden fields.
- Spec backlog gap is closed for MVP.
- Architecture and EndpointMap no longer list the exact Telegram notification list as open for MVP.

## Implementation Guidance For Future Tasks
- Implement only `service_moderation` and explicit `critical_social` rows.
- Reject or skip unknown notification categories/triggers.
- Do not send chat-message, proximity, marketing, engagement or broad family/friendship notifications in MVP.
- Keep in-app state authoritative when Telegram delivery is skipped, rate-limited, opted out or failed.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Blockers
- None for this docs/spec task.
