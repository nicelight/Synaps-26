# TASK-FT008-002 Plan

## Steps
1. Inspect existing `friendship` progress code, map-presence exact-action evidence patterns and current tests.
2. Add a minimal friendship handshake domain model for request state, exact evidence validation, timing windows and safe event payloads.
3. Add an application service that orchestrates progress eligibility, idempotent confirm semantics and safe outbox drafts without persistence/auth/session endpoints.
4. Add unit/integration/contract tests for distance, freshness, windows, idempotency, expiry and safe payloads.
5. Run `npm run lint`, `npm run typecheck`, `npm test`.
6. Update protocol/task reports, Memory Bank navigation/changelog/baseline and backlog status only after PASS.

## Constraints
- Do not implement UI, admin removal, persistence endpoint or auth session.
- Do not accept `display_location` for exact-action evidence.
- Do not emit payload fields containing raw coordinates, verified-location proof inputs or exact distance.
