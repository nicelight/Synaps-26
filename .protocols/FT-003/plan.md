---
description: Protocol plan for FT-003 decomposition.
status: active
---
# FT-003 Plan

## Scope
- Feature: Status selection and custom status unlock.
- Epic: EP-001.
- Owning slice: `status-selection`.
- Contour: User / Telegram Mini App.
- Layers: presentation, application, domain, infrastructure.

## Decomposition
- Prerequisites: `TASK-W0-001`, `TASK-W0-002`, `TASK-W0-008`.
- Implementation tasks: `TASK-FT003-001`, `TASK-FT003-002`, `TASK-FT003-003`.

## Gate
- This feature owns ongoing `/characters/me/status` updates.
- Onboarding may require starting status but must not own ongoing status behavior.
