---
description: Execution plan for TASK-FT009-003 Family UI.
status: active
---
# TASK-FT009-003 Plan

## Visual Thesis
Restrained Telegram Mini App family workspace: calm warm surface, clear membership hierarchy, one bottom action path, no decorative runtime cost.

## Content Plan
- Header: family status and type.
- Foundation: exactly five founders and create action readiness.
- Membership: elder/member role display plus invites.
- Leave flow: none/requested/cancelled/completed state copy and safe actions.

## Interaction Thesis
- CSS-only disabled/sent/denied feedback.
- Sticky bottom action area using safe-area insets.
- Small status labels instead of heavy card grids.

## Runtime Thesis
- Pure TypeScript state builders and static HTML/CSS strings.
- Injected clients only; no global runtime, browser geolocation API, new dependencies or React state loops.

## Steps
1. Mark backlog card `ready -> in_progress` and update router counts.
2. Add `frontend/src/features/family/**` local UI and command contracts.
3. Add e2e tests for creation, invites, leave states, roles, operation_id and privacy.
4. Run `npm run lint`, `npm run typecheck`, `npm test`.
5. If PASS, update docs/backlog to `done`; otherwise record blockers.
