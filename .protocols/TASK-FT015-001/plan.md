# TASK-FT015-001 Plan

## Steps
1. Add Telegram webhook secret config parsing without logging or hard-coded defaults.
2. Add local presentation handler contract for `/api/v1/telegram/webhook` with constant-time secret validation, generic auth/error envelope and safe update parsing/ack.
3. Export the contract from the telegram-notifications slice and backend index.
4. Add deterministic tests for route metadata, valid ack, invalid secret rejection, missing/malformed payload handling and no secret leakage.
5. Run `npm run lint`, `npm run typecheck` and `npm test`.
6. After PASS, update task status, scheduler counts, codebase baseline, changelog, verification and handoff artifacts.

## Fallback
- Rich task fields are present in backlog card and IMPL plan; no fallback beyond FT-015 + contracts needed.

## Acceptance Basis
- REQ-020, REQ-023, REQ-027.
- FT-015 AC: Telegram webhook requires Telegram secret validation.
- Endpoint map: `POST /telegram/webhook`, auth `Telegram secret`, no `operation_id`.
- Security contract: generic auth failures, no secret/raw Telegram leakage.
