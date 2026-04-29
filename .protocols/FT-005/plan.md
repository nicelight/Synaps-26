---
description: Protocol plan for FT-005 decomposition.
status: active
---
# FT-005 Plan

## Scope
- Feature: Public glade chat.
- Epic: EP-002.
- Owning slice: `glade-chat`.
- Contour: User / Telegram Mini App.
- Layers: presentation, application, domain, infrastructure.

## Decomposition
- Prerequisites: `TASK-W0-001`, `TASK-W0-002`, `TASK-W0-006`, `TASK-W0-008`, `TASK-FT002-001`.
- Implementation tasks: `TASK-FT005-001`, `TASK-FT005-002`, `TASK-FT005-003`, `TASK-FT005-004`.

## Gate
- Text history storage exists for chat behavior, but broad admin search remains blocked until scoped/audited spec is closed.
