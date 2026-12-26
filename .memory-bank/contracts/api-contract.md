---
description: API contract rules for endpoints, DTOs, validation, errors and versioning.
status: draft
source_of_truth:
  - doc/EndpointMap.md
  - .memory-bank/prd.md
---
# API Contract

## Base Rules
- All MVP endpoints use `/api/v1` prefix.
- User contour auth uses Telegram init data/session.
- Admin/moderator contour uses `Account` roles and RBAC from [.memory-bank/contracts/security-and-platform.md](security-and-platform.md): security/platform contract for auth, privacy, RBAC, retention and payload safety.
- Every endpoint must declare: method, path, auth requirement, request DTO, response DTO, errors and whether `operation_id` is required.
- Implemented handlers must keep a stable success status policy: `200` for successful queries/updates/current-state command responses and idempotent replays, `201` for newly created top-level addressable resources or operation records, and `204` only when the contract intentionally returns no body.
- `doc/EndpointMap.md` is a target MVP map: rows without exported backend route metadata are `planned` or `foundation/contract-only`, not a promise of currently wired HTTP runtime availability.
- Exported backend route metadata for implemented/foundation handlers must be mentioned in `doc/EndpointMap.md`; contract tests may use this as the minimum API governance check.

## DTO Rules
- DTOs are transport contracts, not domain entities.
- Request DTOs must reject unknown fields unless an explicit compatibility rule allows them.
- Response DTOs must avoid exposing internal ids unless needed by user flow or endpoint contract.
- Timestamps use ISO-8601 UTC.
- User-visible `SseEventEnvelope` uses `created_at` for the envelope timestamp. Event payloads may still use event-specific `occurred_at` fields when allowed by their `EventPayloadSpec`.
- Coordinates use decimal latitude/longitude and must follow location privacy rules.
- Public profile DTOs must not include admin/moderator-only fields.

## Validation Rules
- Validation errors use the common error envelope.
- Field-level validation details must be public-safe.
- Geo validation failures return stable codes such as `LOCATION_STALE`, `LOCATION_ACCURACY_LOW`, `LOCATION_SUSPICIOUS`.
- Auth failures must not reveal whether Telegram id, Account id or Character id exists.

## Error Envelope
```json
{
  "error": {
    "code": "string",
    "message": "string",
    "details": {}
  },
  "trace_id": "string"
}
```

## Error Rules
- `message` is safe for users.
- `details` is allowlisted per error code.
- No raw auth payloads, exact coordinates, private chat ids, secrets, SQL errors or stack traces.
- `trace_id` is opaque and only correlates with server logs.

## Pagination / Cursor Rules
- Chat history and admin lists use cursor-based pagination unless a detailed feature spec says otherwise.
- Cursors must be opaque.
- Reusing an expired cursor returns a stable cursor-expired/resync error where applicable.

## Endpoint Readiness Checklist
Before implementing any endpoint group, the feature spec or task card must name:
- DTO fields and redaction rules
- auth/RBAC rule
- `operation_id` requirement
- idempotency behavior for mutation endpoints
- outbox/audit events emitted
- all main error codes
- integration and contract tests
