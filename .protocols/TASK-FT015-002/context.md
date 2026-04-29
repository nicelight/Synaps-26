---
description: Execution context for TASK-FT015-002 Telegram webhook update_id dispatch boundary.
status: active
---
# TASK-FT015-002 Context

## Loaded Inputs
- `AGENTS.md`: specs-first workflow, docs-first MB sync, architecture micro-check and quality gates.
- `.memory-bank/spec-index.md`, `.memory-bank/index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`: normative routing, REQ-020/REQ-021/REQ-027 basis.
- `doc/ARCHITECTURE.md`: `telegram-notifications` slice, Telegram Webhook contour, presentation/application boundary.
- `.memory-bank/features/FT-015-telegram-notifications.md`: webhook secret validation, notification matrix, privacy/delivery rules.
- `.memory-bank/tasks/backlog.md`, `.memory-bank/tasks/backlog-w3.md`, `.memory-bank/tasks/plans/IMPL-FT-015.md`: task card and implementation plan.
- `.tasks/TASK-FT015-001/*`: foundation implementation/verification/red-verification reports.
- `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/contracts/api-contract.md`, `.memory-bank/contracts/mutation-contract.md`: safe errors, anti-leak, idempotency and notification payload rules.
- `doc/EndpointMap.md`: `POST /telegram/webhook` route contract.
- `backend/src/slices/telegram-notifications/presentation/webhook.ts`, `tests/integration/telegram-webhook.test.mjs`: current code and tests.

## User Decision
- Accepted Telegram webhook updates MUST have numeric `update_id`.
- Payloads without numeric `update_id` are rejected with a safe public error envelope.
- Duplicate or old already processed `update_id` is idempotently ACKed without duplicate dispatch.

## Architecture Micro-Check
- Owning slice: `telegram-notifications`.
- Owning contour: Telegram Webhook.
- Touched layers: slice `presentation` plus a minimal in-slice dispatch/dedup boundary treated as application-adjacent foundation.
- Shared extraction: not justified; parsing, dedup and dispatch boundary are specific to Telegram webhook update processing.

## Fallback
- Richer inputs were available through the task card, feature doc, contracts and prior red-verification; no classic-only fallback was needed.
