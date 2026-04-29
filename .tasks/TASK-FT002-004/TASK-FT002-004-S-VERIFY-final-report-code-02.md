---
description: Verification report for TASK-FT002-004 red-verification semantic fix.
status: final
---
# TASK-FT002-004 Verification Report 02

## Gates
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

## Evidence
- Integration contract tests now include `map.marker_updated outbox draft rejects nested global forbidden auth fields`.
- The repro shape `status_preview.initData` is rejected with `OUTBOX_PAYLOAD_FORBIDDEN_FIELD` before outbox draft serialization completes.
- Nested array/object token-like data is rejected through the same recursive global forbidden pattern check.
- `map.marker_updated outbox draft preserves legitimate nested safe DTO fields` confirms safe nested `display_location`, `beam` and `status_preview` DTO fields still serialize.
- Full `npm test` passed with 34 integration subtests, including 7 `map.marker_updated` contract subtests.

## Verdict
- PASS.
- The reported semantic-fail is resolved.

## Blockers
- None.
