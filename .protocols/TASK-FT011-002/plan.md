---
description: Execution plan for TASK-FT011-002.
status: active
---
# TASK-FT011-002 Plan

## Steps
1. Add congress-owned adapter to common admin chat search and moderation case-grant context retrieval.
2. Export adapter from `congress-chat` slice boundary.
3. Add security regression tests for admin broad search, moderator denial, case-grant context and normal elder access.
4. Update Memory Bank/backlog/protocol evidence.
5. Run `npm run lint`, `npm run typecheck`, `npm test`.

## Constraints
- Admin search inherits reason/query/limit/context/redaction/audit rules from `admin-geo-and-roles` foundation.
- Moderator broad search remains denied.
- Moderator congress reads require FT-012 report/case grant.
- Normal congress access remains active family elder only.
- No raw media/location/auth leak and no public route bypass.
