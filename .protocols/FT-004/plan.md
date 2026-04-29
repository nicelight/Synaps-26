---
description: Protocol plan for FT-004 decomposition.
status: active
---
# FT-004 Plan

## Scope
- Feature: GeoZone domain, districts, spots and user-visible spot behavior.
- Epic: EP-001.
- Owning slice: `geo-zones-and-spots`.
- Contour: User / Admin support.
- Layers: domain, application, infrastructure, presentation for user queries.

## Decomposition
- Prerequisites: `TASK-W0-001`, `TASK-W0-002`.
- Implementation tasks: `TASK-FT004-001`, `TASK-FT004-002`, `TASK-FT004-003`.

## Gate
- Admin `/admin/geo/*` presentation/application belongs to FT-013.
- FT-004 owns geo invariants and validation contracts only.
