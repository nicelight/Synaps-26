---
description: "ADR-003: backend is authoritative for geo/social exact-action rules."
status: active
---
# ADR-003 Server Authoritative Geo

## Decision
All exact geo and social-action rules are computed and enforced by backend/PostGIS, not by client-side map logic.

## Rationale
- Geo-social product rules are abuse-sensitive.
- Client map calculations are useful for preview only and cannot authorize actions.
- `display_location` and `verified_location` must remain separate.

## Consequences
- Precise actions require verified location freshness/accuracy checks.
- Map provider choice must not affect domain rules.
- Location payloads require minimization, redaction and retention controls.
