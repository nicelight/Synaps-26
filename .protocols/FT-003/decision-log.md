---
description: Decision log for FT-003 decomposition.
status: active
---
# FT-003 Decision Log

- Decision: Status topics, presets and custom status gate belong to `status-selection`.
- Decision: Family membership and friend count are read dependencies only.
- Constraint: Status map reflection goes through map-presence read/event integration, not direct map ownership.
