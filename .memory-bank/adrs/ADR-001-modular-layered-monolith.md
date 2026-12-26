---
description: "ADR-001: использовать modular layered monolith с vertical slices для MVP."
status: active
---
# ADR-001 Modular Layered Monolith

## Decision
Synaps MVP uses a modular layered monolith organized by vertical capability slices.

## Rationale
- MVP needs strong domain boundaries without operational cost of microservices.
- Vertical slices let agents implement narrow product capabilities with explicit owning modules.
- Shared business logic is restricted to prevent a dumping-ground shared layer.

## Consequences
- Each feature must identify owning slice and touched layers before implementation.
- Cross-slice interaction must use explicit contracts/interfaces.
- Microservices, Redis, external queues and brokers require a future ADR.
