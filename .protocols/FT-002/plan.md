---
description: Protocol plan for FT-002 decomposition.
status: active
---
# FT-002 Plan

## Scope
- Feature: Map presence, beams, nearby characters and location verification.
- Epic: EP-001.
- Owning slice: `map-presence`.
- Contour: User / Telegram Mini App.
- Layers: presentation, application, domain, infrastructure.

## Decomposition
- Prerequisites: `TASK-W0-001`, `TASK-W0-002`, `TASK-W0-005`, `TASK-W0-008`.
- Implementation tasks: `TASK-FT002-001`, `TASK-FT002-002`, `TASK-FT002-003`, `TASK-FT002-004`.

## Gate
- Backend/PostGIS is authoritative for geo decisions.
- Map provider choice is prerequisite for frontend map implementation, not for domain rules.
