# DTO Drift Report

Дата: 2026-04-29

## Scope
- Источник: `review-05/bug_findings` findings по district message response, SSE envelope naming и success status-code policy.
- Owning slice/contour/layers: `district-chat` / User contour / presentation DTO; `realtime-sse` / Realtime contour / platform presentation serialization; docs in API contract and EndpointMap.
- Shared extraction: не требуется, изменения локальны в DTO serializers/contracts/tests.

## Changes
- `doc/EndpointMap.md`: добавлена success status-code policy для `200/201/204`, формализован `ChatMessageResponse` как top-level common chat message fields + optional idempotency block, добавлен public `SseEventEnvelope.topic_key` и закреплен `created_at` как envelope timestamp.
- `.memory-bank/contracts/api-contract.md`: добавлено правило стабильных success status codes и уточнение, что public SSE envelope использует `created_at`, а `occurred_at` остается payload-specific.
- `.memory-bank/features/FT-016-realtime-sse.md`: закреплены public SSE envelope поля.
- `.memory-bank/changelog.md`: добавлена запись PROJECT-FIXES DTO Drift Alignment.
- `backend/src/slices/district-chat/presentation/district-messages.ts`: send response приведен к common-like top-level shape: `id`, `chat_type`, `chat_id`, `author_character_id`, `author`, `message_type`, `body`, `media_url`, `media_expires_at`, `preview_text`, `created_at`, `revision`, `idempotency`.
- `frontend/src/features/district-chat/district-chat.ts`: send response contract обновлен под тот же shape, чтобы read/send DTO не расходились.
- `backend/src/platform/realtime-sse/index.ts`: public SSE envelope serializer использует `created_at`; `topic_key` остается явным public routing metadata.
- Tests updated: district presentation response contract, district UI send mock and SSE envelope field-name assertion.

## Verification
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.
- `git diff --check`: PASS.

## Residuals
- Большие route availability расхождения из `review-05` не закрывались этим narrow fix; они остаются planned/foundation по `EndpointMap` implementation note.
- `topic_key` публично формализован, но future event producers still need per-event topic authorization and payload allowlist tests before runtime exposure.
- В worktree уже есть широкий набор других незакоммиченных PROJECT-FIXES изменений; этот отчет описывает только DTO drift alignment scope.
