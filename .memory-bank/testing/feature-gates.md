---
description: Минимальные проверки поведения и контрактов перед завершением работы.
status: active
source_of_truth:
  - .memory-bank/requirements.md
  - .memory-bank/contracts/index.md
---
# Feature Gates

## Global Done Gate
A task is not done until it provides evidence for:
- relevant requirements and acceptance criteria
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

## Evidence Location
- Link to the relevant tests and summarize results in the report for the change.
