---
description: Execution plan for TASK-FT005-001 Glade Visibility And Participants.
status: active
---
# TASK-FT005-001 Plan

## Plan
1. Add glade domain rules for participant roles, active participant glade centers, retained access and visibility decisions.
2. Add application-level query/use-case wrappers that require explicit verified-location evidence for nonparticipant visibility.
3. Export `glade-chat` contracts from backend index.
4. Add unit and integration tests for `50 m` visibility, participant retained access, leader/guard roles and display-location denial.
5. Run `npm run lint`, `npm run typecheck` and `npm test`.
6. If verification passes, update reports, backlog counts/status and Memory Bank changelog/baseline.

## Acceptance Basis
- REQ-009.
- FT-005 AC: fixed `50 m` glade around active participant `verified_location`; visibility expands through active participants; participants keep access after leaving; first five participants after initiator become guards.
- State baseline: leader, guard, member, reader, removed and retained access participant states/roles.

## Non-Goals
- Messaging send/storage/lifecycle.
- Persistence repositories and database migrations.
- HTTP endpoints, DTOs or UI.
- Pin/private/close prompt/media TTL behavior.
- Admin chat search or moderator operational access.
