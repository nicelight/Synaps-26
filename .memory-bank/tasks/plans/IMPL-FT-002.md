---
description: Implementation plan for FT-002 Map presence.
status: draft
---
# IMPL-FT-002 Map Presence

## Source Artifacts
- `.memory-bank/features/FT-002-map-presence.md`
- `.memory-bank/contracts/security-and-platform.md`
- `.memory-bank/states/state-machines-baseline.md`
- `doc/ARCHITECTURE.md`

## Goals
- Provide map-first experience with beams, status text, viewport limit/order and location decisions.
- Keep exact location decisions backend-only and privacy-safe at API/SSE boundaries.

## Steps
- Implement location report decision rules and settings defaults; location threshold checks require an explicit `LocationDecisionPolicy` from the caller until a later approved policy spec wires concrete product values.
- Implement viewport query with `30` marker limit and ordering.
- Implement map UI after provider ADR.
- Integrate safe previews from status/chat/family read models only through contracts.

## Expected Touched Files
- `backend/src/slices/map-presence/**`
- `backend/src/platform/geo/**`
- `backend/src/db/migrations/**`
- `frontend/src/features/map/**`
- `tests/**`

## Tests
- Location decision unit tests, viewport integration, privacy/redaction checks, map-first e2e.

## Quality Gates
- `npm run lint`, `npm run typecheck`, `npm test`, map e2e.

## UAT Steps
- Opening Mini App lands on map.
- Viewport displays beams, not avatars, and never more than `30` characters.
