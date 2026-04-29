---
description: Execution plan for TASK-FT002-003 MapLibre Map UI.
status: active
---
# TASK-FT002-003 Plan

## Visual Thesis
Quiet mobile radar: a full-height map surface, restrained dark overlay chrome and clear beam markers that make nearby intent scannable in Telegram WebView.

## Content Plan
- Primary workspace: map canvas with beam markers.
- Support: compact top status strip with visible count and provider state.
- Detail: bottom status-preview rail for nearby marker text.
- Fallback: map-unavailable state with safe retry guidance and textual previews.

## Interaction Thesis
- Beam markers pulse with lightweight CSS only.
- Marker focus maps to the status-preview rail without exposing precise evidence.
- Fallback retry is explicit and does not weaken backend geo rules.

## Runtime Thesis
- No new heavy visual/runtime dependencies.
- Optional MapLibre module boundary allows runtime injection when available.
- Pure render-model functions are deterministic and testable without browser automation.

## Steps
1. Add platform map provider/config and optional MapLibre adapter.
2. Add `map-presence` frontend map screen state, safe marker projection and HTML/CSS shell.
3. Export frontend contracts from `frontend/src/index.ts`.
4. Add e2e map smoke tests for map-first screen, beams not avatars, mobile viewport, fallback and privacy.
5. Run `npm run lint`, `npm run typecheck`, `npm test`.
6. On PASS, update reports, backlog status/counts and changelog.
