---
description: Protocol plan for FT-001 decomposition.
status: active
---
# FT-001 Plan

## Scope
- Feature: Account and Character onboarding.
- Epic: EP-001.
- Owning slice: `account-and-character-onboarding`.
- Contour: User / Telegram Mini App.
- Layers: presentation, application, domain, infrastructure.

## Decomposition
- Prerequisites: `TASK-W0-001`, `TASK-W0-002`, `TASK-W0-003`, `TASK-W0-004`.
- Implementation tasks: `TASK-FT001-001`, `TASK-FT001-002`, `TASK-FT001-003`.

## Gate
- Do not implement `/auth/telegram` until Telegram WebView cookie/session behavior is validated or ADR is approved.
- Preserve ownership: starting status is required here, ongoing status updates belong to `status-selection`.
