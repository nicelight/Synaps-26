---
description: Handoff for TASK-FT003-001 Status Topics And Presets.
status: active
---
# TASK-FT003-001 Handoff

## Status
- Done; verification PASS.

## Notes
- Current status mutation endpoint and custom status gate are reserved for `TASK-FT003-002`.
- No UI, auth/session, map reflection or custom status gate mutation was implemented.
- `status-selection` remains owning slice; onboarding can reference starting status but does not own ongoing status rules.

## Follow-Up
- `TASK-FT003-002` should wire current status mutation, idempotency, custom status unlock and `character.status_updated` outbox event using the existing inactive preset rejection helper.
