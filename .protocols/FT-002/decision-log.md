---
description: Decision log for FT-002 decomposition.
status: active
---
# FT-002 Decision Log

- Decision: `map-presence` owns location reports, location state, viewport visibility and character settings.
- Decision: `display_location` is exposed with redaction; raw `verified_location` stays server-side.
- Decision: MapLibre MVP uses ADR-005 provider approach: project-owned style URL plus configurable MapTiler-compatible provider input; provider outages degrade rendering only.
- Decision: Map provider never owns character visibility, location redaction, verified-location rules or exact-action authorization.
