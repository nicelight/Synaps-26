---
description: Semantic-fix report for TASK-FT009-002 Family Invites And Leave Flow after red verification.
status: final
---
# TASK-FT009-002 Semantic-Fix Report

## Verdict
- semantic-fail resolved

## Fixes
- Updated `0007_family_foundation` so member leave/delete preservation blocks only rows with an active elder record; removed elder history no longer blocks `leave_requested` persistence.
- Added partial unique indexes for one current `family_members` row per character across `active`/`leave_requested` states and one pending `family_invites` row per family/invited character.
- Split reject/expire invite outbox drafts into `family.invite_rejected` and `family.invite_expired` instead of overloading `family.invite_created`.
- Updated `family.*` EventPayloadSpec and contract/application tests for distinct invite lifecycle events.

## Regression Coverage
- Domain test covers removed elder leave request allowance while active elders remain blocked.
- Migration smoke tests assert active-elder trigger filtering and the two partial unique indexes.
- DB verification smoke exercises active elder leave rejection, removed elder leave persistence, duplicate active membership rejection and duplicate pending invite rejection on PostgreSQL/PostGIS.
- Application/EventPayloadSpec tests assert reject/expire events use distinct event types with safe payloads.

## Verification
- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm test`: PASS
- `npm run db:verify`: PASS

## Scope
- No UI, governance, congress, admin, auth/session or cross-slice shared extraction changes.
