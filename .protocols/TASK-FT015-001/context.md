# TASK-FT015-001 Context

## Loaded Sources
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/tasks/backlog.md`
- `.memory-bank/tasks/backlog-w3.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/features/FT-015-telegram-notifications.md`
- `.memory-bank/tasks/plans/IMPL-FT-015.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`
- `doc/EndpointMap.md` section 14 Telegram notifications
- `.memory-bank/architecture/codebase-baseline.md`

## Richer Inputs
- Source Artifacts: FT-015 feature doc, security/platform contract, API/mutation/data contracts, endpoint map section 14.
- Constraints: implement only Telegram webhook foundation under `backend/src/slices/telegram-notifications/presentation`, platform config and deterministic tests as needed.
- Invariants: webhook transport is untrusted until secret validation; bot token and webhook secrets come from protected runtime config; auth failures use generic public-safe error envelope; raw Telegram/auth/secrets must not be logged or returned.
- Verification Targets: invalid Telegram webhook secret is rejected, generic auth failure, no secret logging, safe parse/ack foundation.

## Micro-Check
- Owning slice: `telegram-notifications`.
- Owning contour: Telegram Webhook.
- Touched layers: slice `presentation`, platform `config`, tests.
- Shared extraction: not justified. The webhook handler contract is local to `telegram-notifications`; only runtime secret parsing belongs in existing `platform/config`.

## Scope Guard
- No outbound notification dispatch.
- No notification matrix sending.
- No external Telegram API calls.
- No product event consumption.
- No DB migration or outbox emission.
