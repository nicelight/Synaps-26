---
description: Protocol plan for FT-007 decomposition.
status: active
---
# FT-007 Plan

## Scope
- Feature: Persistent district chat.
- Epic: EP-002.
- Owning slice: `district-chat`.
- Contour: User / Telegram Mini App.
- Layers: presentation, application, domain, infrastructure.

## Decomposition
- Prerequisites: `TASK-W0-001`, `TASK-W0-002`, `TASK-W0-008`, `TASK-FT002-001`, `TASK-FT004-001`.
- Implementation tasks: `TASK-FT007-001`, `TASK-FT007-002`, `TASK-FT007-003`.

## Gate
- District geometry is read from `geo-zones-and-spots`; district-chat must not mutate GeoZone.
