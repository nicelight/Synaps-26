---
description: Execution context for TASK-W0-010 Telegram WebView cookie session unblocker.
status: active
---
# TASK-W0-010 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w0.md`
- `.memory-bank/features/FT-001-account-and-character-onboarding.md`
- `.memory-bank/tasks/plans/IMPL-FT-001.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/adrs/ADR-004-telegram-webview-session.md`
- `doc/EndpointMap.md`
- Existing onboarding/auth-adjacent source and tests under `backend/src/**` and `tests/**`.

## Rationale
- User decision overrides the previous blocker: implement HTTP-only cookie session as the working default now and do not wait for separate Telegram WebView evidence.
- Remaining production risk is documented as deployment evidence, not as a code blocker.

## Architecture Micro-Check
- Owning capability slice: `account-and-character-onboarding`.
- Owning contour: User / Telegram Mini App.
- Touched layers: platform `auth/session` primitives, slice `presentation/application` auth boundary, tests and Memory Bank docs.
- Shared justification: platform auth/session and HTTP error envelope are explicitly allowed platform primitives in `doc/ARCHITECTURE.md`; no product business rules are extracted to shared.

## Richer Inputs
- Found: task card, FT-001 feature doc, IMPL-FT-001 plan, security/API/mutation/data contracts, ADR-004 and EndpointMap auth section.
- Fallback: existing code patterns for controller-level handlers and in-memory test adapters.
