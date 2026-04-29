---
description: Execution context for TASK-W0-008 event payload allowlists and topic auth spec.
status: active
---
# TASK-W0-008 Context

## Task
- TASK-ID: `TASK-W0-008`
- Title: Event Payload Allowlists And Topic Auth Spec
- Scope: docs/spec only; no runtime code.
- Backlog status at start: `ready -> in_progress`.

## Loaded Sources
- `AGENTS.md`: project operating guide and docs-first rules.
- `.memory-bank/commands/execute.md`: execute protocol.
- `.memory-bank/mbb/index.md`: Memory Bank documentation rules.
- `.memory-bank/index.md`: Memory Bank router.
- `.memory-bank/tasks/backlog.md`: TASK-W0-008 card and downstream event-producing task dependencies.
- `.memory-bank/spec-index.md`: normative source router.
- `.memory-bank/product.md`: product privacy and realtime constraints.
- `.memory-bank/requirements.md`: REQ-021, REQ-022, REQ-023, REQ-024, REQ-027.
- `doc/ARCHITECTURE.md`: realtime and internal event contours.
- `.memory-bank/contracts/security-and-platform.md`: security/platform contract to update.
- `.memory-bank/contracts/mutation-contract.md`: mutation/outbox contract to update.
- `.memory-bank/testing/feature-gates.md`: feature gates to update.
- `doc/EndpointMap.md`: events, SSE envelope, realtime section and open detailed spec items.
- `.memory-bank/features/FT-016-realtime-sse.md`: FT-016 acceptance and verification targets.
- `.memory-bank/tasks/plans/IMPL-FT-016.md`: implementation plan dependency on approved event payload specs.
- `.memory-bank/spec-backlog.md`: open per-event payload allowlist gap.
- `.memory-bank/changelog.md`: Memory Bank change log.
- `.protocols/AUTONOMOUS-RUN/status.md`: autonomous run status to update.

## Richer Inputs
- Found explicit backlog fields: `Touched files`, `Tests`, `Verify`, `Docs`.
- Found normative inputs from user request: security/platform contract, mutation contract, feature gates, EndpointMap event/SSE/outbox sections, FT-016 docs and autonomous status.
- Fallback: no separate richer task card exists beyond `.memory-bank/tasks/backlog.md`; execution uses task card plus normative specs.

## Architecture Micro-Check
- Owning capability slice: platform `security/platform` contract readiness for event producers; FT-016 uses platform `realtime-sse`.
- Owning contours: Internal Event contour and Realtime contour.
- Touched layers: spec/contract/testing documentation only.
- Shared extraction: not applicable; this task defines normative allowlists and authorization, not reusable runtime code.

## Privacy Invariants
- No raw `verified_location` or exact coordinates in public events.
- No raw Telegram `initData`, hashes, bot tokens, session secrets or webhook secrets in outbox/SSE/audit payloads.
- No private chat content without participant authorization or explicit case grant.
- No unrelated private account, participant, moderation or location data in event payloads.
