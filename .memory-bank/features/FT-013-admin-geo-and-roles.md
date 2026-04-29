---
description: FT-013 Web Admin for geo management, roles, reports, families and character admin changes.
status: draft
epic: EP-005
source_of_truth:
  - doc/PRD.md
  - doc/EndpointMap.md
---
# FT-013 Admin Geo And Roles

## Use Cases
- Admin reviews accounts, characters and profiles.
- Admin manages moderator roles, blocks and reports.
- Admin creates/edits/disables cities, districts and spots through the Admin contour.
- Admin assigns `bot` gender or `просвященный` property.

## Acceptance Criteria
- Admin can create, update and disable districts and spots.
- Admin geo mutations own presentation/application orchestration and MUST call or reuse `geo-zones-and-spots` validation contracts for geometry/state invariants.
- Admin location list is grouped by city and district.
- Moderator cannot appoint moderators if that is admin-only.
- Admin can view families and elder composition.
- Admin-only gender and enlightened changes are auditable.
- Admin chat search/read covers retained `glade`, `whisper`, `district` and `congress` text history and must enforce allowlisted reason, required non-empty case-insensitive query, max `20` matches, `10` before/`10` after context, sensitive redaction and mandatory audit without raw query/hash/content according to [.memory-bank/contracts/security-and-platform.md](../contracts/security-and-platform.md): security/platform contract.

## Edge Cases & Failure Modes
- Non-admin calls admin endpoint: reject.
- Invalid geo geometry or duplicate spot code: reject.
- Admin changes with reused `operation_id`: idempotent result.

## Verification Targets
- Endpoint map: `/admin/geo/*`, `/admin/accounts/{account_id}/roles`, `/admin/characters/{character_id}/gender`, `/admin/characters/{character_id}/enlightened`, `/admin/chat-search?reason_code&q&...`.
- Events: `account.roles_updated`, `character.enlightened_updated`.

## Test Strategy Pointers
- E2E admin flows for location and role changes.
- Integration tests for RBAC and audit events.
