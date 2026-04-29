---
description: Verification notes for TASK-FT007-001 District Chat Domain.
status: active
---
# TASK-FT007-001 Verification

## Acceptance Basis
- REQ-011: districts are `GeoZone` records with persistent district chats.
- FT-007 AC: every district has persistent `районка` chat and history is persistent.
- Task scope: persistent district chat creation/model and data ownership tests; no write endpoint/UI/auth/realtime.

## Gate Results
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- `npm run db:verify`: PASS against configured PostgreSQL/PostGIS database.

## Evidence
- Unit: `tests/unit/district-chat-domain.test.mjs` covers active district-only creation, spot rejection, disabled district rejection, missing-chat invariant and ensure behavior.
- Integration: `tests/integration/district-chat-data-ownership.test.mjs` covers migration co-ownership metadata, district-only FK path, active district backfill, trigger presence and disabled/non-active direct insert guard SQL.
- DB: `tests/db/verify-db.mjs` verifies auto-created district chat and rejects spot-linked plus disabled district direct `district_chats` rows.

## Verdict
- PASS.

## Red Verification
- SEMANTIC_VERDICT: semantic-fail.
- Reason: `0005_district_chat` leaves a persistence hole where a direct `district_chats` insert for an existing disabled district is accepted, and it changes the geo-owned `districts` schema while declaring only `district-chat` ownership.
- Report: `.tasks/TASK-FT007-001/TASK-FT007-001-S-RED-VERIFY-final-report-code-01.md`.

## Red-Fix Resolution
- Persistence fix: `district_chats_reject_inactive_district_before_write` rejects direct insert/update unless the referenced district maps to an active `geo_zones.zone_kind = 'district'` row.
- Ownership fix: `0005_district_chat` declares both `district-chat` and `geo-zones-and-spots` because it adds the geo-owned `(districts.id, districts.geo_zone_id)` constraint needed for the district chat FK.
- Semantic status: red verification semantic-fail is resolved for the reported conditions.

## Red Verification R2
- SEMANTIC_VERDICT: semantic-pass.
- Reason: direct `district_chats` insert/update for disabled/non-active districts is rejected by the DB guard, non-district/spot targeting remains rejected, migration co-ownership is explicit in code and specs, and no new cross-slice runtime mutation or scope creep was found.
- Evidence: `npm test` PASS; `npm run db:verify` PASS against configured PostgreSQL/PostGIS database.
- Report: `.tasks/TASK-FT007-001/TASK-FT007-001-S-RED-VERIFY-R2-final-report-code-01.md`.
