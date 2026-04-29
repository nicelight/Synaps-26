---
description: Execution plan for TASK-FT012-002.
status: final
---
# TASK-FT012-002 Plan

## Goal
- Implement block graph semantics and map visibility integration so blocked characters are hidden from map results except when already tied to a shared conversation.

## Steps
1. Add moderation-owned block graph visibility decision for active blocks, removed blocks and shared-conversation exceptions.
2. Extend map-presence viewport visibility hooks to allow the shared-conversation exception without moving moderation rules into map-presence.
3. Add regression tests for active block hiding, unblock/removed block behavior, self-block denial already present and map shared-conversation visibility.
4. Update protocols, task report, backlog and Memory Bank changelog/baseline.
5. Run required gates.

## Richer Inputs
- Found task card fields in `.memory-bank/tasks/backlog-w3.md`: touched files, tests and verify target.
- Used FT-012 acceptance criteria and security/platform contracts as normative behavior basis.
