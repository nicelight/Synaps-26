---
description: Decision log for FT-004 decomposition.
status: active
---
# FT-004 Decision Log

- Decision: GeoZone invariants belong to `geo-zones-and-spots`.
- Decision: Admin geo UI/commands are not duplicated here; they consume FT-004 validation contracts from FT-013.
- Constraint: Glade is computed around participants and is never stored as `GeoZone`.
