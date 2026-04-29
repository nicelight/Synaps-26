---
description: Protocol plan for FT-013 decomposition.
status: active
---
# FT-013 Plan

## Scope
- Feature: Admin geo and roles.
- Epic: EP-005.
- Owning slice: `admin-geo-and-roles`.
- Contour: Admin / Web Admin.
- Layers: presentation, application, infrastructure; domain policy for admin-only role/character changes.

## Decomposition
- Prerequisites: `TASK-W0-001`, `TASK-W0-002`, `TASK-W0-006`, `TASK-W0-008`, `TASK-FT004-001`.
- Implementation tasks: `TASK-FT013-001`, `TASK-FT013-002`, `TASK-FT013-003`, `TASK-FT013-004`.

## Gate
- Admin geo presentation/application belongs here; geo invariants stay in FT-004 validation contracts.
