---
description: Execution plan for TASK-FT004-003 Spot Map UI.
status: active
---
# TASK-FT004-003 Plan

## Visual Thesis
Mobile-first operational map layer: quiet dark map surface, compact spot chips and a bottom list that feels native in Telegram WebView.

## Content Plan
- Map markers for active social/trash spots.
- Bottom list with name, description and kind label.
- Detail state that shows far-safe copy or injected nearby MVP options.
- Empty state for no visible MVP spots.

## Interaction Thesis
- Cheap CSS-only tap targets and horizontal list scrolling.
- No per-frame React/state animation.
- Details are rendered from explicit injected DTO, not inferred from location.

## Runtime Thesis
- Pure TypeScript view-model functions and string renderer.
- No new dependencies, no MapLibre provider secrets, no direct geolocation API.
- Privacy filtering happens before state/HTML rendering.

## Steps
1. Add local `geo-zones-and-spots` frontend spot UI model and renderer.
2. Integrate safe spots into existing map screen state/rendering.
3. Add e2e/static tests for visible kinds, far/near details, privacy and mobile layout.
4. Update protocol/task reports and Memory Bank status after verification.

## Verification Targets
- `npm run lint`
- `npm run typecheck`
- `npm test`
