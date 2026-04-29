---
description: Second adversarial semantic verification report after semantic fix for TASK-FT007-001 District Chat Domain.
status: final
---
# TASK-FT007-001 Red Verification R2 Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-pass.

## Scope Checked
- Prior red report: `.tasks/TASK-FT007-001/TASK-FT007-001-S-RED-VERIFY-final-report-code-01.md`.
- Red-fix report: `.tasks/TASK-FT007-001/TASK-FT007-001-S-RED-FIX-final-report-code-01.md`.
- Migration/tests/specs checked: `backend/src/db/migrations/0005_district_chat.ts`, `tests/integration/district-chat-data-ownership.test.mjs`, `tests/db/verify-db.mjs`, `tests/db/migrations.test.mjs`, `.memory-bank/contracts/data-model-contract.md`, `.memory-bank/features/FT-004-geo-zones-and-spots.md`, `.memory-bank/features/FT-007-district-chat.md`, `.memory-bank/architecture/codebase-baseline.md`.

## Substance Findings
- Direct `district_chats` insert/update for disabled or non-active districts is now rejected at the DB boundary by `district_chats_reject_inactive_district_before_write`, which validates `geo_zones.zone_kind = 'district'` and `geo_zones.state = 'active'` before chat creation/retargeting.
- Non-district/spot targeting remains rejected: subtype integrity prevents creating a district for a spot GeoZone, and the new `district_chats` guard rejects direct chat rows without an active district identity.
- Migration ownership is now honest and acceptable: `0005_district_chat` declares both `district-chat` and `geo-zones-and-spots`, while specs explicitly allow this boundary-enabling constraint and prohibit geo business-state mutation.
- No new cross-slice runtime mutation or scope creep found: no write endpoint, UI, auth/session, realtime, outbox, admin geo mutation or geo business-state change was added.

## Hidden Assumptions
- Existing district chat history may remain after a district is later disabled. This is explicitly documented in FT-007 and the data-model contract, so it is not a semantic defect for this task.
- The guard protects creation/retargeting, not arbitrary future maintenance scripts that disable the trigger. That is normal DB operational risk, not task-local semantic failure.

## Cross-Boundary Impact
- The only cross-slice schema coupling is the `(districts.id, districts.geo_zone_id)` referential constraint needed for district chat identity.
- The coupling is now documented as a boundary migration and does not transfer ownership of District/GeoZone state to `district-chat`.

## State/Data Consistency
- Active districts are backfilled and maintained by triggers.
- Disabled/non-active districts cannot receive newly created or retargeted district chat rows through direct `district_chats` writes.
- Spot/non-district rows cannot masquerade as district chats.

## Operational Evidence
- `npm test`: PASS.
- `npm run db:verify`: PASS against configured PostgreSQL/PostGIS database.

## How This Could Still Be Wrong
- If product later requires deleting or hiding district chat history immediately when a district is disabled, the current preservation behavior will need a new explicit requirement and migration. Current specs state the opposite.

## Counterproposal / Escalation Path
- No escalation required for the reported semantic-fail conditions.
- Future `TASK-FT007-002` should continue to treat DB rows as guarded persistence and implement write access by verified district location without bypassing this invariant.
