---
description: Execution plan for TASK-FT003-003 Status Picker UI.
status: active
---
# TASK-FT003-003 Plan

## Visual Thesis
Calm mobile control sheet over the map-first product: status topics are compact, readable chips with one clear save path and visible locked custom-status affordance.

## Content Plan
- Current status summary.
- Active topic/preset picker.
- Locked custom status section with unlock rule.
- Bottom viewport-safe save action and feedback.

## Interaction Thesis
- Selection is immediate in local state.
- Save action uses injected mutation client and explicit operation id.
- Locked custom status stays visible, disabled and explanatory.

## Runtime Thesis
- Pure TypeScript view-model plus static HTML/CSS string.
- No runtime UI library, no CSS-in-JS, no heavy animation.
- Uses `100svh` and safe-area padding for Telegram WebView.

## Steps
1. Add status picker client/data/view-model/render module.
2. Export status feature from frontend root.
3. Add e2e status tests for presets, locked custom status and mobile viewport safety.
4. Update protocol/task reports and backlog state after PASS.
5. Run `npm run lint`, `npm run typecheck`, `npm test`.
