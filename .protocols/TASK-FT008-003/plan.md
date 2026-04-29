---
description: Execution plan for TASK-FT008-003 Friendship UI And Admin Removal Hook.
status: active
---
# TASK-FT008-003 Plan

## Steps
1. Create local `friendship` frontend DTOs, view models, injected client contracts and safe mocks.
2. Render mobile-first progress UI with locked/unlocked friend CTA and copy aligned to same public glade `10` messages each.
3. Add handshake request/confirm helpers using injected client methods, `operation_id`, request id and backend distance/freshness contract copy.
4. Add contract-only admin removal hook shape that is disabled/role-gated and never performs runtime admin access without explicit enablement.
5. Add e2e/static coverage for progress UI, locked/unlocked CTA, handshake feedback, command payloads and removal denial/hook shape.
6. Run `npm run lint`, `npm run typecheck`, `npm test`.
7. Update reports, Memory Bank/backlog status and handoff only after PASS.

## Constraints
- No backend, admin runtime access, auth/session, direct geolocation or moderation UI implementation.
- No shared extraction or new dependencies.
- All mutation command helpers must require `operation_id`.
- Admin removal remains contract-only and disabled until backend/admin foundation exists.
