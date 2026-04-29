---
description: Execution plan for TASK-FT005-003 Glade Chat UI.
status: active
---
# TASK-FT005-003 Plan

## Visual Thesis
- A translucent local chat sheet sits lightly over the map, with clear first-message activation and a compact conversation marker after the second participant replies.

## Content Plan
- Glade list and visible detail.
- First-message join/activation guidance.
- Message list, media TTL copy, close prompt, pin feedback.
- Collapsed marker reopen state.

## Interaction Thesis
- Collapse/reopen is represented as state and marker CTA, not a heavy animation system.
- Send feedback uses text state and one cheap CSS transition/animation.
- Composer remains safe in Telegram WebView bottom zones via `100svh` and safe-area CSS.

## Runtime Thesis
- Pure TypeScript state transforms and static HTML/CSS strings.
- No new dependencies, no runtime CSS-in-JS, no browser geolocation or upload transport.

## Steps
1. Add local `glade-chat` frontend DTOs, view models, injected client helpers and safe mocks.
2. Render visible glade list/detail, translucent/collapsible chat, marker reopen and mobile-safe composer.
3. Add command helpers for create/send/pin/close-prompt response with client-side `4096` guard and error feedback.
4. Add e2e/static coverage for first message activation, marker collapse/reopen, media TTL copy/no raw URL, pin limit, close prompt and mobile composer.
5. Run gates and update reports/backlog after PASS.
