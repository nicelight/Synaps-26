---
description: Execution plan for TASK-FT007-003 District Chat UI.
status: active
---
# TASK-FT007-003 Plan

## Visual Thesis
Calm Telegram Mini App chat surface: district identity, readable persistent history, one clear composer action, and restrained denial feedback.

## Content Plan
- Header: current district and write availability.
- Body: existing district messages with public author labels and empty-state fallback.
- Detail: location/write state explanation for stale/outside/accuracy/denied states.
- Final CTA: bottom safe-area composer when write is allowed, disabled affordance when denied.

## Interaction Thesis
- Denied sends produce a short CSS shake/fade text state, not a heavy runtime animation.
- Composer stays stable at bottom with safe-area padding for Telegram WebView keyboards.
- Message list remains plain layout, no card mosaic.

## Runtime Thesis
- Pure TypeScript view-model and HTML/CSS string rendering, no new dependency.
- No browser/geolocation APIs; all state comes from injected client/context.
- CSS-only transform/opacity animation for denied feedback.

## Steps
1. Add district chat frontend DTOs, injected client contract, view-model, send command and mock client.
2. Add mobile-safe HTML/CSS renderer and denied-state model.
3. Export district chat feature from frontend root.
4. Add e2e/static tests for allowed send, denied states, message display, composer contract and safe layout.
5. Run lint/typecheck/test and update reports/backlog based on verdict.
