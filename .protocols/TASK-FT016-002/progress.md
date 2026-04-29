---
description: Progress log for TASK-FT016-002.
status: active
---
# TASK-FT016-002 Progress

## 2026-04-29
- Started from ready backlog card and loaded normative realtime/security/platform specs.
- Identified continuation from `TASK-FT016-001`: SSE auth/cursor lifecycle exists; viewport subscription/topic filtering is missing.
- Implemented viewport subscription store, map viewport handler, active viewport topic authorizer, safe realtime publisher adapter and frontend realtime helpers.
- Added realtime tests for viewport constraints, active-topic delivery, unauthorized replay denial, safe publisher delivery and frontend cookie credentials.
- Fixed red-verification semantic-fail by making viewport subscription ids server-issued and binding authorization to the active owner `sessionId` plus `characterId`.
- Added regression coverage for cross-session `subscription_id` hijack denial and old-topic replay denial after replacement.
