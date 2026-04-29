---
description: Runbook for Telegram bot/webhook secret rotation and protected runtime configuration.
status: draft
---
# Secret Rotation Runbook

## Scope
Telegram bot token, webhook secret and map provider secrets.

## Rules
- Secrets are stored only in protected runtime configuration.
- Secrets are never committed, logged, included in errors, audit payloads or outbox payloads.
- Shared secret comparisons should use constant-time comparison where applicable.

## Rotation Steps
1. Add new secret version to runtime configuration.
2. Deploy code/config that accepts current and next versions during a short overlap window.
3. Switch provider/webhook to new secret.
4. Remove old secret after verification.
5. Record rotation audit note without secret values.
