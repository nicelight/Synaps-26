---
description: EP-002 Local Communication: glade chat, whisper and district chat.
status: draft
source_of_truth:
  - doc/PRD.md
  - doc/EndpointMap.md
---
# EP-002 Local Communication

## Value
Превратить карту в место локального общения: публичные беседы рядом, приватный шепот один-на-один и постоянная районка.

## Success Metrics
- Пользователь может вступить в первую публичную беседу рядом.
- Пользователь может начать приватный whisper только при разрешенной близости.
- Районка доступна для чтения и записи по verified-положению в районе.

## Acceptance Criteria
- Public glade chat visibility is computed from `50 m` glades of active participants.
- First message can turn into a public conversation once another character responds.
- Whisper content is hidden from normal users and available to moderators only as operational access.
- District chat write access requires current verified location inside the district.

## Features
- [.memory-bank/features/FT-005-glade-chat.md](../features/FT-005-glade-chat.md): public local conversations and glade visibility.
- [.memory-bank/features/FT-006-whisper-chat.md](../features/FT-006-whisper-chat.md): private one-to-one chat within glade.
- [.memory-bank/features/FT-007-district-chat.md](../features/FT-007-district-chat.md): persistent district chat by verified location.

## Constraints / Invariants
- Chat message text limit is `4096` characters.
- Media messages expire from chat and server after `5` minutes.
- Moderator access to sensitive chats must be auditable.
