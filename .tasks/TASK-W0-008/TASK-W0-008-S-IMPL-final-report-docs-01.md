---
description: Implementation report for TASK-W0-008 docs/spec changes.
status: final
---
# TASK-W0-008 Implementation Report

## Scope
- Implemented docs/spec only.
- No runtime code, migrations, tests or frontend/backend source files were changed.

## Changes
- Expanded `.memory-bank/contracts/security-and-platform.md` with initial `EventPayloadSpec` groups, global forbidden fields, deny-by-default topic authorization and a pre-execution checklist.
- Updated `.memory-bank/contracts/mutation-contract.md` so event-emitting mutations must name an approved `EventPayloadSpec` before implementation and map initial slices to event groups.
- Updated `.memory-bank/testing/feature-gates.md` with event-producing contract gates and stronger FT-016 expectations.
- Reframed the spec-backlog gap from missing allowlists/topic auth to later exact serializer JSON schemas.
- Updated `doc/EndpointMap.md` open items to point to the new `EventPayloadSpec` contract.
- Updated backlog/autonomous status and task protocols.

## Privacy Review
- Raw `verified_location`, exact coordinates for other users, raw Telegram `initData`, secrets, private chat content without participant/case grant and unrelated private data are globally forbidden.
- Topic delivery is deny-by-default and checked at delivery time.

## Result
- Event-producing tasks can now name `EventPayloadSpec` before execution.
