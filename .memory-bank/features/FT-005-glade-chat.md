---
description: FT-005 Public glade chat with local visibility, participants, leader, guards, pinning and media TTL.
status: draft
epic: EP-002
source_of_truth:
  - doc/PRD.md
  - doc/GLOSSARY.md
  - doc/EndpointMap.md
---
# FT-005 Glade Chat

## Use Cases
- User starts local public conversation from map UI.
- Nearby user opens first message and replies, activating conversation marker.
- Participants keep access after leaving glade.
- Leader pins, privatizes, transfers leadership or deletes conversation.

## Acceptance Criteria
- Glade radius is fixed `50 m` around each active participant's `verified_location`.
- Visibility expands through active participants but glade itself remains computed, not stored as GeoZone.
- First send joins the character as participant.
- First map message appears in the bottom-left common chat for characters in initiator glade; after a second character replies, the common message disappears and a conversation marker appears roughly midway between initiator and second participant.
- Glade chat UI is translucent, has a collapse button, and collapsed chat is reopened from the conversation marker.
- First `5` participants after initiator become guards.
- Inactivity for `5` minutes starts close prompt; no answer for `1` minute closes conversation.
- Media messages expire from chat and server after `5` minutes.
- Text history must be stored so admin search/read can return retained glade content under the approved reason, query, redaction, context and audit rules.

## Edge Cases & Failure Modes
- User outside all participant glades cannot read until retained-access applies.
- Message over `4096` characters is rejected.
- Pin limit of `5` per player is enforced.

## Verification Targets
- Endpoint map: `/glade-chats`, `/glade-chats/{chat_id}/messages`, `/glade-chats/{chat_id}/pin`, `/media/chat-images`.
- Related admin endpoint: `/admin/chat-search?reason_code&q&...` requires [.memory-bank/contracts/security-and-platform.md](../contracts/security-and-platform.md): allowlisted reason, required query, max `20` matches, `10` before/`10` after context, retention, redaction and audit rules.
- Events: `glade_chat.created`, `glade_chat.message_sent`, `glade_chat.pinned`.

## Test Strategy Pointers
- Unit tests for glade visibility and participant roles.
- Integration tests for close prompt, pin limit and retained access.
- E2E test for first map message, second-user activation, midpoint marker, collapse and reopen flow.
