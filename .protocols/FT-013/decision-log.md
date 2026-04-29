---
description: Decision log for FT-013 decomposition.
status: active
---
# FT-013 Decision Log

- Decision: `/admin/geo/*` UI and command orchestration belong to `admin-geo-and-roles`.
- Decision: Admin geo commands must call or reuse `geo-zones-and-spots` validation contracts.
- Constraint: Role changes and admin-only character changes are audited and idempotent.
