---
description: Implementation report for TASK-W0-007 Telegram notification matrix spec.
status: active
---
# TASK-W0-007 Implementation Report

## Scope
- Docs/spec only; no runtime code changed.
- Owning slice: `telegram-notifications`.
- Owning contour: Telegram Webhook, consuming safe internal events/application commands.

## Changes
- Defined MVP Telegram notification matrix in `FT-015` with trigger, recipient, payload, rate limit and opt-out behavior.
- Added security/platform notification contract and forbidden payload rules.
- Closed/reframed stale open references in FT-015 decision log, spec backlog, architecture and EndpointMap.

## Matrix Summary
- Approved categories: `service_moderation`, `critical_social`.
- Approved triggers: `moderation.report_status_changed`, `moderation.character_restricted`, `critical_social.friendship_action_required`, `critical_social.family_action_required`.
- Not approved in MVP: standalone broad `family`, `friendship`, marketing, engagement, proximity, chat-message and map-presence notifications.

## Verification Pending
- Deterministic local gates still need to run: `npm run lint`, `npm run typecheck`, `npm test`.
