---
description: Minimum verification gates per feature before a TASK can be marked done.
status: active
source_of_truth:
  - .memory-bank/requirements.md
  - .memory-bank/features/index.md
  - .memory-bank/contracts/index.md
---
# Feature Gates

## Global Done Gate
A task is not done until it provides evidence for:
- relevant REQ and FT acceptance criteria
- endpoint/DTO contract tests where an API boundary changed
- idempotency/outbox tests for important mutations
- named `EventPayloadSpec` coverage for every event-producing mutation or publisher integration
- security/privacy checks for auth, location, chat, admin or moderator flows
- Memory Bank update if behavior, contracts or boundaries changed

## Event-Producing Contract Gate
- Before execution, every event-producing task MUST name the `EventPayloadSpec` row it will use from [.memory-bank/contracts/security-and-platform.md](../contracts/security-and-platform.md).
- Contract tests MUST prove allowed fields, forbidden field exclusion, topic authorization and unauthorized delivery denial for each initial event group touched by the task.
- Forbidden field checks MUST include raw `verified_location`, exact coordinates for other users, raw `initData`, secrets, private chat content without participant/case grant and unrelated private data.
- If a task cannot name an `EventPayloadSpec`, it is not implementation-ready and must stay `planned` or `blocked`.

## Feature Gate Matrix
| Feature | Minimum gates |
|---|---|
| FT-001 | onboarding e2e, auth negative tests, Account/Character integration, initial `wanderer/provisional` state |
| FT-002 | location decision unit tests, viewport limit and ordering integration, privacy/redaction checks, map-first e2e |
| FT-003 | status gate unit tests, custom status e2e, map reflection check |
| FT-004 | geometry validation, admin geo RBAC, social/trash visibility e2e |
| FT-005 | glade visibility, participant roles, message limit, media TTL, pin/close prompt integration |
| FT-006 | whisper proximity, single active whisper, participant-only access, admin audited search/read, moderator case-bound access |
| FT-007 | district containment, stale location denial, persistent history integration |
| FT-008 | message progress, handshake distance, idempotent confirm, expiry windows |
| FT-009 | founder full-mesh, family tag/name validation, leave lifecycle, location checks |
| FT-010 | vote thresholds, blocked council, idempotent ballot, audit trail |
| FT-011 | membership access, leave revocation, non-member denial |
| FT-012 | report lifecycle, block graph, context grant audit, derived self-block denial invariant |
| FT-013 | admin RBAC, role changes audit, geo admin flows, admin-only character changes |
| FT-014 | room lifecycle, location/trust checks, no reward/gameplay leakage |
| FT-015 | webhook secret validation, notification matrix tests after spec is closed |
| FT-016 | SSE auth, topic filtering, cursor reconnect/resync, payload allowlist, unauthorized replay denial, per-topic `EventPayloadSpec` contract tests |

## Evidence Location
- Operational evidence goes to `.tasks/TASK-<ID>/`.
- Memory Bank stores only short conclusions and links when needed.
