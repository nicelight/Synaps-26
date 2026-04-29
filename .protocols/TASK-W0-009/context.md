---
description: Execution context for TASK-W0-009 Family Meet-In-One-Place Spec.
status: active
---
# TASK-W0-009 Context

## Task
- TASK-ID: `TASK-W0-009`
- Scope: docs/spec only; no runtime code.
- Backlog card: `.memory-bank/tasks/backlog.md`, `TASK-W0-009`.
- Feature: `.memory-bank/features/FT-009-family-foundation.md`.
- REQs: `REQ-014`, `REQ-027`.

## Loaded Normative Inputs
- `AGENTS.md`
- `.memory-bank/commands/execute.md`
- `.memory-bank/mbb/index.md`
- `.memory-bank/spec-index.md`
- `.memory-bank/index.md`
- `.memory-bank/product.md`
- `.memory-bank/requirements.md`
- `doc/ARCHITECTURE.md`
- `.memory-bank/features/FT-009-family-foundation.md`
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/features/FT-008-friendship.md`
- `.protocols/FT-009/decision-log.md`
- `.protocols/FT-002/decision-log.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/contracts/data-model-contract.md`
- `.memory-bank/contracts/api-contract.md`
- `.memory-bank/contracts/mutation-contract.md`
- `.memory-bank/states/state-machines-baseline.md`
- `.memory-bank/testing/index.md`
- `.memory-bank/testing/feature-gates.md`
- `.memory-bank/spec-backlog.md`
- `.protocols/AUTONOMOUS-RUN/status.md`

## RICHER Inputs
- Source Artifacts: FT-009, FT-002, security/platform, data-model, mutation, testing docs.
- Normative Inputs: explicit backlog card and spec-index sources.
- Constraints: backend-authoritative exact actions, `verified_location` only, no `display_location` for authorization.
- Invariants: privacy/minimization, no exact coordinates in normal payloads/events.
- Verification Targets: acceptance review for distance, freshness, accuracy and founder synchronization rules; local deterministic gates.

## Fallback
- Richer fields were present in the backlog card. Fallback used only for broader context routing through feature docs, requirements, architecture and contracts.

## Architecture Micro-Check
- Owning capability slice: `family-foundation`.
- Owning contour: User / Telegram Mini App exact-action flow.
- Touched layers: Memory Bank feature spec, protocol decision log, spec backlog and operational task artifacts.
- Cross-slice read: `family-foundation` reads `map-presence` verified-location decision data; it does not mutate presence.
- Shared extraction: not applicable; docs-only spec clarification.
