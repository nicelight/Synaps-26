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
Дать семье возможность принимать решения на совете старейшин и обсуждать их в закрытом чате совета — конгрессе.

## Success Metrics
- `5` взаимных друзей могут создать семью при выполнении location rules.
- Действующие старейшины семьи могут общаться в конгрессе.
- Elders can vote and the system preserves decision history.

## Acceptance Criteria
- Family creation requires `5` founders with all `10` established friendship pairs.
- Founders become the initial elders.
- Leave request lasts `7` days and can be cancelled before completion.
- Family decisions are blocked when council composition is invalid.
- История, отправка и получение сообщений доступны только действующим старейшинам своей семьи с активным членством. Утрата любого из этих условий закрывает доступ. [REQ-016](../requirements.md)

## Constraints / Invariants
- Domain term is `Family`; product term is `Семья`.
- MVP uses `state` and `white` family types; `gray` is reserved.
