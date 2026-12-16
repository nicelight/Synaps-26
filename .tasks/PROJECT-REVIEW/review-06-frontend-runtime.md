# Review 06: frontend runtime readiness

Дата: 2026-04-29

Scope: `frontend` и `frontend-admin` runtime readiness: app bootstrap, rendering, Telegram Mini App behavior, mobile layout, CSS-only mock vs real UI, API wiring, duplicate renders, token/cookie behavior, разрыв между tested string renderers и deployable app.

## Итог

Текущее состояние не выглядит готовым к runtime/deploy как frontend-приложение. Код хорошо покрывает pure TypeScript render-model контракты, DTO/command shapes и строковый HTML smoke, но нет фактического браузерного bootstrap, HTML entrypoint, mounted root, роутинга, real UI lifecycle, Telegram WebApp integration и полной API wiring. `frontend-admin` еще менее готов: это набор route/label/summary adapters без runtime shell и HTTP clients.

## Findings

### HIGH: Нет deployable browser app bootstrap для Mini App и Web Admin

Refs:
- `package.json:6-17`
- `tsconfig.json:14-15`
- `frontend/src/index.ts:1-19`
- `frontend-admin/src/index.ts:1-13`

В проекте есть только `tsc` build в `dist` и Node-based tests. Нет `index.html`, dev/prod bundler script, browser entrypoint, DOM mount, router, app root, CSS injection или deployment asset pipeline. `frontend/src/index.ts` и `frontend-admin/src/index.ts` только экспортируют metadata и функции. Это значит, что `describeMiniAppShell()` подтверждает строку `telegram-mini-app:map`, но не подтверждает, что Telegram Mini App реально открывается, рендерится и управляет состоянием в браузере.

Impact: нельзя считать frontend/frontend-admin runtime-ready; тесты могут проходить при полном отсутствии запускаемого UI.

### HIGH: E2E тесты проверяют string renderers, а не реальный browser/WebView UI

Refs:
- `tests/e2e/map/map-ui.test.mjs:6-8`, `tests/e2e/map/map-ui.test.mjs:40-46`
- `tests/e2e/onboarding/onboarding-flow.test.mjs:6-8`, `tests/e2e/onboarding/onboarding-flow.test.mjs:26-36`
- `tests/e2e/glade-chat/glade-chat-ui.test.mjs:6-8`, `tests/e2e/glade-chat/glade-chat-ui.test.mjs:18-34`
- `tests/e2e/friendship/friendship-ui.test.mjs:6-8`, `tests/e2e/friendship/friendship-ui.test.mjs:17-32`

`e2e` tests import compiled modules from `dist/...` and call `create*State()` plus `render*Html()`. There is no browser automation, no DOM mounting, no event dispatch, no CSS layout calculation, no Telegram WebView constraints, no network, no hydration/lifecycle. Mobile readiness is mostly asserted by `viewportWidth <= 480` flags and regex checks for `100svh` / `env(safe-area-inset-bottom)`.

Impact: текущие tests prove only deterministic string output. They do not prove deployable UI behavior, mobile layout, duplicated renders, click handlers, focus/keyboard behavior, safe-area correctness or runtime regressions.

### HIGH: Telegram Mini App behavior is not wired to `window.Telegram.WebApp`

Refs:
- `frontend/src/features/onboarding/onboarding-flow.ts:8-10`
- `frontend/src/features/onboarding/onboarding-flow.ts:178-184`
- `frontend/src/features/onboarding/onboarding-flow.ts:210-239`
- Grep evidence: no `window.Telegram`, `WebApp`, `ready`, `expand`, `MainButton`, `BackButton` usages in `frontend/src`.

The Mini App auth helper accepts an injected `{ initData }` runtime and posts it to `/api/v1/auth/telegram`, but it never reads `window.Telegram.WebApp.initData`, never calls `ready()`/`expand()`, never handles Telegram theme, viewport changes, back button, main button, closing confirmation or WebView lifecycle. This is fine as a unit-testable boundary, but not as actual Mini App runtime behavior.

Impact: opening inside Telegram is not validated. Runtime may fail before auth because no code obtains Telegram init data from the actual WebApp object.

### HIGH: Map is mostly CSS/static HTML; MapLibre is not integrated with the rendered map UI

Refs:
- `frontend/src/features/map/map-screen.ts:68-99`
- `frontend/src/features/map/map-screen.ts:102-128`
- `frontend/src/features/map/map-screen.ts:130-149`
- `frontend/src/platform/map/maplibre.ts:30-58`
- `tests/e2e/map/map-ui.test.mjs:89-99`

`createMapScreenState()` stores marker lat/lon, but `renderMapScreenHtml()` renders marker buttons without using lat/lon for positioning. The CSS gives `.synaps-beam` relative positioning and transform, but no per-marker coordinates. `createMapLibreRenderer()` can instantiate a MapLibre-like map, but no application code mounts the rendered marker state into a MapLibre container, subscribes to map move/zoom, updates viewport queries or draws overlays. The e2e MapLibre test only checks unavailable behavior with `container: null` and `maplibre: null`.

Impact: current map UI can show beam strings/buttons, but not a real interactive map-first presence surface. It does not prove MapLibre rendering, marker placement, panning/zooming, viewport requests or fallback recovery.

### HIGH: Root Mini App shell does not expose several implemented feature UIs

Refs:
- `frontend/src/index.ts:11-19`
- `frontend/src/features/glade-chat/index.ts:1-47`
- `frontend/src/features/friendship/index.ts:1-48`
- `frontend/src/features/family/index.ts:1-59`
- `tests/e2e/glade-chat/glade-chat-ui.test.mjs:6-8`
- `tests/e2e/friendship/friendship-ui.test.mjs:6-8`
- `tests/e2e/family/family-ui.test.mjs:6-8`

Root `frontend/src/index.ts` exports map, geo, onboarding, status, district-chat, mini-games, moderation and platform helpers. It does not export glade-chat, friendship, family or family-governance from the Mini App root. Tests for those UIs import deep feature paths directly instead of the app shell.

Impact: even as a library shell, the root app surface is inconsistent with the product core loop. A deployable app assembled from `frontend/src/index.ts` would miss important user flows unless it imports deep feature modules separately.

### HIGH: API wiring is partial; most UI actions use injected clients/mocks, not real HTTP clients

Refs:
- `frontend/src/features/onboarding/onboarding-flow.ts:210-239`
- `frontend/src/features/status/status-picker.ts:42-45`, `frontend/src/features/status/status-picker.ts:151-164`, `frontend/src/features/status/status-picker.ts:192-233`
- `frontend-admin/src/features/geo/index.ts:65-76`, `frontend-admin/src/features/geo/index.ts:78-104`
- `frontend-admin/src/features/chat-search/index.ts:12-18`
- `frontend/src/platform/realtime/index.ts:17-57`

The onboarding feature has a real `fetch` client with `credentials: "include"`. Realtime has URL/request builders only. Status/glade/district/friendship/family/admin flows are mostly interfaces, safe mocks, route constants or injected clients. `frontend-admin` exposes route strings and summary/label helpers but no authenticated fetch client, no RBAC/session handling, no forms, no mutation submission, no error handling and no app state.

Impact: tested command payload shapes do not prove that the deployed UI can call backend endpoints, handle cookies/CORS/errors, refresh data, update screens or recover from failed requests.

### MEDIUM: Cookie-first direction is correct, but production cookie/WebView readiness is not proven

Refs:
- `frontend/src/features/onboarding/onboarding-flow.ts:213-239`
- `tests/e2e/onboarding/onboarding-flow.test.mjs:57-75`, `tests/e2e/onboarding/onboarding-flow.test.mjs:77-122`
- `.memory-bank/adrs/ADR-004-telegram-webview-session.md:21-41`
- `.memory-bank/contracts/security-and-platform.md:19-23`

Good: frontend onboarding uses `credentials: "include"`, response type is `session: "cookie"`, tests assert no bearer token fields, and grep did not find `localStorage`/`sessionStorage` token usage in frontend sources. Gap: ADR-004 explicitly requires target Telegram WebView cookie round-trip evidence before production readiness. Current tests mock `fetch` and do not prove `Secure; SameSite=None` cookie behavior across actual app/API origins, HTTPS, CORS and Telegram WebView.

Impact: auth/session implementation may be contract-correct but still fail in real Telegram WebView deployment.

### MEDIUM: Duplicate render/lifecycle risks are untested because there is no lifecycle

Refs:
- `frontend/src/features/map/map-screen.ts:102-128`
- `frontend/src/features/onboarding/onboarding-flow.ts:242-254`
- `frontend/src/platform/map/maplibre.ts:3-6`, `frontend/src/platform/map/maplibre.ts:30-58`

Renderers are pure string functions, so they can be called repeatedly without visible duplicate DOM in tests. But the actual risk area is app lifecycle: mounting twice, attaching duplicate event listeners, creating multiple MapLibre instances, opening multiple SSE streams, or leaving old maps/subscriptions alive. There is no mounted app code, cleanup path or browser test that could detect these issues. `MapLibreLikeMap` has optional `remove`, but no runtime owner calls it because there is no owner component/shell.

Impact: no evidence that the deployed app avoids duplicated renders, duplicate subscriptions or leaked map instances.

### MEDIUM: Mobile layout checks are CSS-token checks, not layout/runtime checks

Refs:
- `frontend/src/features/map/map-screen.ts:130-149`
- `frontend/src/features/onboarding/onboarding-flow.ts:257-264`
- `frontend/src/features/status/status-picker.ts:183-190`
- `tests/e2e/onboarding/onboarding-flow.test.mjs:31-36`
- `tests/e2e/friendship/friendship-ui.test.mjs:19-32`

CSS uses `100svh` and `env(safe-area-inset-bottom)`, which is the right direction. But tests only regex the CSS strings and inspect `viewport.mobile` booleans. They do not verify real viewport height, Telegram WebView resize, soft keyboard overlap, horizontal scroll, safe-area behavior, tap targets, fixed footer overlap, or actual CSS cascade in a browser.

Impact: mobile readiness is plausible but not proven.

## Positive notes

- No evidence of browser token storage: grep found no `localStorage`/`sessionStorage` token usage in `frontend/src` or `frontend-admin/src`.
- Onboarding HTTP client consistently uses `credentials: "include"` for the implemented calls.
- String renderers escape HTML before injecting user-visible text in checked map/onboarding/status paths.
- Specs and ADRs clearly define the intended runtime bar; current implementation is below that bar mostly because it is contract/render-model first, not because the contracts are internally inconsistent.

## Recommended readiness bar before calling frontend runtime-ready

1. Add real browser entrypoints for Mini App and Web Admin: HTML, bundle/dev server/build artifact, root mount, CSS loading, app shell routing.
2. Wire Mini App runtime to `window.Telegram.WebApp`: `initData`, `ready`, `expand`, viewport/theme/back-button behavior and safe fallback outside Telegram.
3. Connect map shell to MapLibre lifecycle and marker overlays: mount, update, cleanup, viewport changes, backend `/map/characters`, fallback recovery.
4. Add real HTTP clients for status, map, chat, friendship, family, admin geo/roles/chat-search and error-envelope handling with `credentials: "include"`.
5. Replace or supplement string-renderer e2e with browser/WebView-like tests that click, type, resize, assert DOM, assert no duplicate mounts/SSE streams and verify mobile layout.
6. Capture Telegram WebView cookie round-trip evidence for `Secure; SameSite=None` before production readiness claim.
