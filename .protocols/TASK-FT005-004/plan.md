---
description: Execution plan for TASK-FT005-004.
status: active
---
# TASK-FT005-004 Plan

## Steps
1. Load spec/task/security context and prior verification reports.
2. Inspect existing admin chat search foundation, glade chat message contracts and moderation case-grant retrieval.
3. Add a glade-specific infrastructure adapter into the common admin chat search contract.
4. Preserve moderator broad-search denial and verify glade case-grant retrieval remains bounded.
5. Update task protocols/reports/backlog and Memory Bank baseline/changelog.
6. Run `npm run lint`, `npm run typecheck`, `npm test`.

## Acceptance Mapping
- Admin broad glade search: `createGladeAdminChatSearchRepository` emits `conversationType: glade` records consumed by existing admin search foundation.
- Moderator broad search denied: existing `admin.chat.search` RBAC is tested against glade-only repository.
- Case-grant glade context remains: `createGladeModerationContextMessagesAdapter` feeds existing FT-012 bounded report-context query.
- Redaction/audit/query/limit/context: inherited from `searchAdminChatMessages` and HTTP handler.
- No raw URL/location/auth leak: adapter maps only safe message metadata and does not forward raw media URLs/location/auth fields.
- No backend bypass: no direct search endpoint or moderator broad lookup added.
