---
description: Handoff notes for TASK-W0-004 Telegram WebView Session Decision.
status: active
---
# TASK-W0-004 Handoff

## Summary
- `TASK-W0-004` completed and verified PASS.
- ADR-004 is the accepted MVP session decision: cookie-first HTTP-only `Secure` session transport, no `localStorage` token storage, replacement ADR required if cookie round trips fail.

## Follow-Up For FT-001 Runtime Tasks
- Implement `/auth/telegram` with server-issued opaque session id in HTTP-only `Secure` cookie when the deployed Telegram WebView supports cookie round trips.
- Do not store session tokens in `localStorage`.
- If cookie round trips fail in the target deployment, stop and create a replacement ADR before any bearer-token fallback.
