---
description: FT-012 Reports, blocks, unblock, moderator context and safety access.
status: draft
epic: EP-005
source_of_truth:
  - doc/PRD.md
  - doc/GLOSSARY.md
  - doc/EndpointMap.md
---
# FT-012 Moderation And Safety

## Use Cases
- User reports another character.
- User blocks and unblocks another character.
- Moderator reviews report context and updates status.

## Acceptance Criteria
- Report includes target when determinable and description.
- Blocked character is hidden from blocker map except already shared conversations.
- Blocked character can still participate in conversations where already a participant.
- Moderator sees conversations where reporter already participates.
- Sensitive moderator access is auditable.
- Moderator chat/whisper access must be case-bound or break-glass according to [.memory-bank/contracts/security-and-platform.md](../contracts/security-and-platform.md): moderation access contract.

## Edge Cases & Failure Modes
- User tries to block self: reject.
- Report target cannot be inferred: UI/API must require target before submission.
- Moderator without role cannot access report context.

## Verification Targets
- Endpoint map: `/reports`, `/blocks`, `/admin/reports/*`, `/admin/reports/{report_id}/context-chats`.
- Related admin endpoint: `/admin/chat-search?reason_code&q&...` is allowed for admins under approved reason/query/context/redaction/audit rules; moderator read remains report/case-grant-only.
- Errors: `REPORT_DESCRIPTION_REQUIRED`, `BLOCK_SELF_FORBIDDEN`, `MODERATOR_ONLY`.

## Test Strategy Pointers
- Integration tests for block graph and report lifecycle.
- Security tests for moderator/admin boundaries.
