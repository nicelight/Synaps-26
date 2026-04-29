---
description: Execution plan for TASK-FT010-002 Family Governance UI.
status: active
---
# TASK-FT010-002 Plan

## Richer Inputs
- Found: task-card route in `.memory-bank/tasks/backlog-w2.md`, implementation plan `IMPL-FT-010`, FT-010 feature spec, mutation/security/API contracts, state baseline and EndpointMap governance endpoints.
- Fallback: because task-card scope conflicts with the user prompt, use FT-010 + contracts + explicit prompt scope as implementation basis.

## Steps
1. Add local `frontend/src/features/family-governance/**` render model, command helpers and lightweight CSS for Telegram Mini App WebView.
2. Add static/e2e tests proving elder-only UI state, thresholds copy, blocked council state, terminal states, safe `operation_id` ballot command and privacy exclusions.
3. Run `npm run lint`, `npm run typecheck`, `npm test`.
4. Update task/protocol reports and backlog/router only if verification PASS.

## Acceptance Basis
- Elder-only vote/proposal UI state.
- Threshold copy: `4/5` normal, `3/5` member removal, `4/5` elder removal, unanimous restore where applicable.
- Blocked/incomplete council state.
- Cast ballot command sends `operation_id` through injected client.
- Terminal vote states are visible and non-actionable.
- No private data, location, auth/session or direct geolocation leaks.
