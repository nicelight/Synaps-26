---
description: Execution plan for TASK-FT006-003 whisper operational access.
status: active
---
# TASK-FT006-003 Plan

## Plan
1. Add a whisper-owned operational access adapter that maps retained whisper messages to common admin search records and moderation case-context records.
2. Export the adapter from `whisper-chat` without adding public routes or changing RBAC policy.
3. Add security tests for admin broad search, moderator broad-search denial, case-grant whisper context and normal-user participant-only privacy.
4. Update Memory Bank/backlog/changelog and task reports.
5. Run `npm run lint`, `npm run typecheck` and `npm test`.

## Verification Targets
- Admin can search/read retained whisper text through the common audited admin chat search foundation.
- Moderator cannot broad-search whisper content.
- Moderator can retrieve whisper context only through an active report-context grant.
- Responses redact exact location/auth data and expired media URL/body.
- No public whisper operational bypass is introduced.
