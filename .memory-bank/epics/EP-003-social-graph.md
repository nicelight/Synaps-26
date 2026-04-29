---
description: EP-003 Social Graph: friendship through conversation and physical proximity.
status: draft
source_of_truth:
  - doc/PRD.md
  - doc/BRIEF.md
---
# EP-003 Social Graph

## Value
Сделать дружбу подтвержденной офлайн-взаимностью, а не простым нажатием кнопки.

## Success Metrics
- Пользователь может увидеть progress к дружбе после взаимного общения.
- Дружба создается только после nearly synchronous action and handshake-distance validation.
- Friendship becomes a reliable prerequisite for families and future social mechanics.

## Acceptance Criteria
- Both characters must write at least `10` messages each in the same public glade chat.
- Friendship confirmation requires `verified_location` freshness <= `10 sec` and distance <= `5 m`.
- Non-premium users cannot remove friends directly without admin path.

## Features
- [.memory-bank/features/FT-008-friendship.md](../features/FT-008-friendship.md): friendship progress and handshake-distance confirmation.

## Constraints / Invariants
- Handshake distance is not glade distance.
- Friendship is a bidirectional social relationship between characters.
