---
description: Adversarial semantic/security verification report for TASK-FT002-004.
status: final
---
# TASK-FT002-004 RED-VERIFY Report

## Semantic Verdict
- semantic-fail.

## Finding
- Critical: `map.marker_updated` payload validation is disciplined but incomplete for nested payloads. `backend/src/platform/outbox/event-payload-contract.ts:49-56` allowlists only top-level keys, while `backend/src/slices/map-presence/application/map-marker-updated-event.ts:61-68` copies nested `display_location`, `beam` and `status_preview` objects into the outbox payload. The per-event forbidden list at `backend/src/slices/map-presence/application/map-marker-updated-event.ts:29-41` does not include the global forbidden fields from `.memory-bank/contracts/security-and-platform.md:118-121`, such as raw `initData`, Telegram hashes/tokens, secrets and private content. Result: a nested forbidden field inside an otherwise allowlisted object can pass the contract and be serialized into `OutboxEvent`.

## Evidence
- Runtime repro against current `dist` accepted and serialized `status_preview.initData`:

```text
node -e "import('./dist/backend/src/index.js').then((backend) => { const draft = backend.createMapMarkerUpdatedOutboxDraft({ marker: { marker_id: 'marker-1', character_id: 'char-2', display_location: { lat: 55.751244, lon: 37.618423 }, display_precision_meters: 50, beam: { inner_point_color: 'female' }, status_preview: { text: 'safe', initData: 'RAW_TELEGRAM_INIT_DATA' }, revision: '42' }, viewportSubscriptionId: 'viewport_123', occurredAt: new Date('2026-04-28T12:00:00.000Z') }); console.log(JSON.stringify(draft.payload)); })"
```

Observed payload:

```json
{"marker_id":"marker-1","character_id":"char-2","display_location":{"lat":55.751244,"lon":37.618423},"display_precision_meters":50,"beam":{"inner_point_color":"female"},"status_preview":{"text":"safe","initData":"RAW_TELEGRAM_INIT_DATA"},"visibility_state":"visible","revision":"42","occurred_at":"2026-04-28T12:00:00.000Z"}
```

## Contract Mismatch
- `.memory-bank/contracts/security-and-platform.md:118-121` makes global forbidden fields apply to every outbox/SSE/notification payload.
- `.memory-bank/contracts/security-and-platform.md:128` allows only safe `display_location`, beam/status preview, visibility state, revision and occurred time for `map.marker_updated`.
- `.memory-bank/contracts/security-and-platform.md:162-168` requires forbidden field exclusion tests. Current tests cover `verified_location`, report inputs and one nested location field, but not the global forbidden set or nested extra keys inside allowed objects.

## Scope And Boundary Assessment
- No evidence of outbox worker/SSE scope creep: implementation remains a contract helper and map-presence draft builder.
- Topic key format is narrow and rejects coordinate-like ids; `canReceiveMapMarkerUpdatedTopic` requires an authenticated character and matching active viewport subscription id.
- Realtime owning-domain boundary is mostly preserved: map-presence builds the event from marker DTOs, while platform outbox owns generic contract checks.
- The failure is in the platform contract strength and nested DTO serialization, not in adding broad realtime transport.

## Hidden Assumptions
- The implementation assumes TypeScript `MapCharacterMarkerDto` shape guarantees nested object safety at runtime. The tests and exported JS API use plain objects, so this is not a durable security boundary.
- The implementation assumes copying already-decided safe marker DTOs is sufficient, but the contract helper is presented as an enforcement mechanism and must reject unsafe nested payloads independently.

## How This Could Still Be Wrong After A Superficial Fix
- Adding only `initData` to `forbiddenPayloadFieldNames` would still miss other global forbidden aliases and arbitrary nested extra fields.
- Keeping top-level-only allowlist means nested payloads can drift from the `EventPayloadSpec` without tests noticing.
- Sanitizing only `status_preview` would still leave `display_location` and `beam` as object-copy surfaces.

## Counterproposal
- Make `map.marker_updated` builder construct nested DTOs field-by-field instead of copying nested objects wholesale.
- Extend platform/event contract validation to support nested allowlist/schema checks or per-event validator functions for allowed nested keys.
- Add contract tests for nested global forbidden fields (`initData`, token/secret-like names), unexpected nested keys in `status_preview`/`beam`/`display_location`, and exact-coordinate leak attempts through nested allowed objects.
