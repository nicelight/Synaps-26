---
description: "EP-004 Families and Governance: family foundation, elders, votes and congress."
status: draft
source_of_truth:
  - .memory-bank/prd.md
  - doc/BRIEF.md
  - doc/EndpointMap.md
---
# EP-004 Families Governance

## Value
Создать первую устойчивую социальную группу: Семью, совет старейшин, голосования и семейный чат `конгресс`.

## Success Metrics
- `5` взаимных друзей могут создать семью при выполнении location rules.
- Family members can communicate in congress.
- Elders can vote and the system preserves decision history.

## Acceptance Criteria
- Family creation requires `5` founders with all `10` established friendship pairs.
- Founders become the initial elders.
- Leave request lasts `7` days and can be cancelled before completion.
- Family decisions are blocked when council composition is invalid.

## Constraints / Invariants
- Domain term is `Family`; product term is `Семья`.
- MVP uses `state` and `white` family types; `gray` is reserved.
