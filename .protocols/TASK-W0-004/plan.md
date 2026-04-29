---
description: Execution plan for TASK-W0-004 Telegram WebView Session Decision.
status: active
---
# TASK-W0-004 Plan

## Goal
Close the W0 prerequisite for Telegram Mini App session transport so FT-001 auth implementation has a safe MVP path and cannot use unsafe browser storage for tokens.

## Steps
1. Move backlog status from `ready` to `in_progress` at task start.
2. Add an accepted ADR for Telegram WebView session transport.
3. Minimally synchronize `.memory-bank/contracts/security-and-platform.md`, `doc/ARCHITECTURE.md`, ADR index and FT-001 decision log if needed.
4. Update `.memory-bank/changelog.md`.
5. Run deterministic checks: `npm run lint`, `npm run typecheck`, `npm test`.
6. Record verification evidence and move backlog status to `done` only after PASS.

## Decision Constraints
- Prefer HTTP-only `Secure` cookie with `SameSite=None` for deployed HTTPS Telegram WebView sessions when supported.
- Do not store access or refresh tokens in `localStorage`.
- If Telegram WebView deployment testing proves cookies impossible, stop runtime auth implementation and open a replacement ADR gate before using any bearer-token alternative.

## Non-Goals
- No `/auth/telegram` runtime implementation.
- No frontend session storage implementation.
- No broad platform abstraction changes.
