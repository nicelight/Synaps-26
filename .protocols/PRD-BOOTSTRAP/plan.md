---
description: План bootstrap-процесса /prd для переноса PRD Synaps MVP в Memory Bank.
status: archived
---
# PRD Bootstrap Plan

## Inputs
- [.memory-bank/prd.md](../../.memory-bank/prd.md): рабочий PRD MVP.
- [doc/BRIEF.md](../../doc/BRIEF.md): продуктовый brief и privacy tone.
- [.memory-bank/glossary.md](../../.memory-bank/glossary.md): normative vocabulary MVP.
- [doc/EndpointMap.md](../../doc/EndpointMap.md): первичный API/DTO/event skeleton.

## Mode
- Interactive by default.
- Current run proceeds with draft Memory Bank artifacts because provided inputs are sufficient for L1-L3 decomposition.
- Open questions remain recorded in [decision-log.md](decision-log.md) and should be resolved before moving affected feature specs to `active`.

## Steps
1. Normalize product brief into `.memory-bank/product.md`.
2. Extract REQ IDs and RTM into `.memory-bank/requirements.md`.
3. Create L2 epics aligned to MVP milestones.
4. Create L3 features aligned to vertical slices and endpoint map sections.
5. Refresh testing strategy and `.memory-bank/index.md` navigation.
6. Run `mb-review` gate.

## Micro-check Before Implementation
- Owning capability slice: not applicable, documentation/spec bootstrap across product layer.
- Owning contour: product/spec contour.
- Touched layers: Memory Bank L1-L3, testing index, protocol artifacts.
- Shared extraction: not applicable; no code shared layer changes.
