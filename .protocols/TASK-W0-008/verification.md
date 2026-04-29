---
description: Verification evidence for TASK-W0-008.
status: active
---
# TASK-W0-008 Verification

## Acceptance Criteria
- Security/platform contract defines initial event groups, allowed fields, forbidden fields and topic authorization.
- Mutation contract requires event-producing tasks to name `EventPayloadSpec` before execution.
- Feature gates define contract checklist before event-producing tasks can proceed.
- Strict privacy preserved: no raw verified location, exact coordinates, `initData`, secrets, private chat content without grant or unrelated private data.
- Deterministic checks run locally: `npm run lint`, `npm run typecheck`, `npm test`.

## Commands
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS. Evidence: build passed; harness self-test passed; smoke/DB tests 9/9 passed; unit/integration/e2e harness tests 1/1 each passed.

## Contract Review
- PASS: `.memory-bank/contracts/security-and-platform.md` defines initial `EventPayloadSpec` groups for account, character, map, geo/district/spot, glade, whisper, district chat, friendship, family, congress, report, roles and mini-game events.
- PASS: Global forbidden fields include raw `verified_location`, exact coordinates for other users, raw `initData`, Telegram/auth/session secrets, private chat content without participant/case grant and unrelated private data.
- PASS: Topic authorization is deny-by-default, delivery-time checked and scoped to self, viewport, authorized chats, family/congress membership, involved social actions, report ownership, mini-game participation or case grants.
- PASS: `.memory-bank/contracts/mutation-contract.md` requires every event-emitting mutation to name an approved `EventPayloadSpec` before implementation starts.
- PASS: `.memory-bank/testing/feature-gates.md` requires `EventPayloadSpec` coverage and forbidden-field/topic-auth tests before event-producing tasks can execute.

## Verdict
- PASS.
