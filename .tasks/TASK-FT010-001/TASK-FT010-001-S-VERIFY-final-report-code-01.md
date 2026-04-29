---
description: Verification report for TASK-FT010-001 Family Vote Domain.
status: final
---
# TASK-FT010-001 Verification Report

## Verdict
- PASS.

## Evidence
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- `npm run db:verify`: PASS on configured PostgreSQL/PostGIS database.

## Coverage
- Vote thresholds: normal `4 of 5`, member removal `3 of 5`, elder removal `4 of 5`.
- Council validity: incomplete council blocks new non-restoration decisions; restoration requires unanimous remaining active elders.
- Role constraints: active elder/member required for proposals and ballots.
- Mutation safety: actor-scoped idempotency replay and mismatch behavior.
- Event safety: `family.vote_*` payload allowlist, forbidden-field rejection and family-topic authorization.
