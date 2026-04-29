---
description: Execution context for TASK-FT013-004 admin chat search.
status: active
---
# TASK-FT013-004 Context

## Loaded Sources
- `AGENTS.md`: specs-first, Docs First, Windows UTF-8 and minimal-change rules.
- `.memory-bank/commands/execute.md`: task execution protocol and subagent guidance.
- `.memory-bank/spec-index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`.
- `doc/ARCHITECTURE.md`, `doc/EndpointMap.md`.
- `.memory-bank/tasks/backlog.md`, `.memory-bank/tasks/backlog-w3.md`.
- `.memory-bank/features/FT-013-admin-geo-and-roles.md`.
- `.memory-bank/features/FT-005-glade-chat.md`, `.memory-bank/features/FT-006-whisper-chat.md`, `.memory-bank/features/FT-011-congress-chat.md`.
- `.memory-bank/contracts/security-and-platform.md`.
- `.memory-bank/runbooks/moderation-case-access.md`.

## Task Scope
- TASK-ID: `TASK-FT013-004`.
- Owning capability slice: `admin-geo-and-roles` for `/admin/chat-search` orchestration.
- Supporting policy/source slice: `moderation-and-safety` for moderator case-grant access remains unchanged.
- Owning contour: Admin contour; Moderator contour must remain case-grant-only.
- Touched layers: application, presentation, minimal frontend-admin adapter, tests and Memory Bank docs.
- Shared extraction: not justified; use local in-memory adapter contracts because persistence does not yet exist.

## Richer Inputs
- Found task-card fields: REQs, Depends on, Touched files, Tests, Verify, Docs.
- Normative inputs: security-and-platform contract, moderation-case-access runbook, FT-013 AC, EndpointMap `/admin/chat-search` row.
- Fallback: existing in-memory application/presentation style from `admin-geo-and-roles` and `moderation-and-safety`.

## Constraints
- Admin-only broad search across retained `glade`, `whisper`, `district`, `congress` text.
- Moderators denied except existing report/case-grant paths; no broad moderator search.
- `reason_code` allowlist: `safety_investigation`, `user_support`, `abuse_prevention`, `legal_request`, `system_debug`.
- Required non-empty `q`, case-insensitive matching, max 20 matches.
- Each match returns at most 10 messages before and 10 messages after in same conversation.
- Response redacts sensitive location/auth/raw media URL.
- Audit must be created before returning content and must not contain raw query, query hash, message content or excerpts.
- Stable public error envelope; no token fallback.
