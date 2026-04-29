---
description: Индекс boundary contracts для API, security, privacy, idempotency, events and moderation access.
status: active
---
# Contracts Index

- [.memory-bank/contracts/security-and-platform.md](security-and-platform.md): security/privacy platform contract for auth, secrets, location, RBAC, retention, idempotency, outbox/SSE and error anti-leak rules.
- [.memory-bank/contracts/api-contract.md](api-contract.md): API, DTO, validation, error and endpoint readiness rules.
- [.memory-bank/contracts/mutation-contract.md](mutation-contract.md): endpoint-level `operation_id`, idempotency and `OutboxEvent` rules.
- [.memory-bank/contracts/data-model-contract.md](data-model-contract.md): persistence ownership, aggregates and cross-slice data access rules.

## Status
- Detailed per-slice DTO schemas remain draft/open in `doc/EndpointMap.md` and must be specified before implementing each endpoint group.
