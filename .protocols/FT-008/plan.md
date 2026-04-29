---
description: Protocol plan for FT-008 decomposition.
status: active
---
# FT-008 Plan

## Scope
- Feature: Friendship through public conversation progress and handshake distance.
- Epic: EP-003.
- Owning slice: `friendship`.
- Contour: User / Telegram Mini App.
- Layers: presentation, application, domain, infrastructure.

## Decomposition
- Prerequisites: `TASK-W0-001`, `TASK-W0-002`, `TASK-W0-008`, `TASK-FT002-001`, `TASK-FT005-002`.
- Implementation tasks: `TASK-FT008-001`, `TASK-FT008-002`, `TASK-FT008-003`.

## Gate
- Friendship may read glade message counts and presence verified location; it must not mutate chat or presence state.
