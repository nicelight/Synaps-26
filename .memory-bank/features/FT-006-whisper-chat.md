---
description: FT-006 One-to-one whisper chat within glade proximity.
status: draft
epic: EP-002
source_of_truth:
  - doc/PRD.md
  - doc/GLOSSARY.md
  - doc/EndpointMap.md
---
# FT-006 Whisper Chat

## Use Cases
- User starts one-to-one private whisper with another character in glade.
- Participant sends messages and ends whisper.
- Admin can search/read retained whisper content through approved admin chat search; moderator can inspect whisper only through a report/case grant or break-glass.

## Acceptance Criteria
- Whisper is only between two characters.
- User can participate in only one active whisper at a time.
- Normal users cannot see other users' whisper content.
- Map shows `беседует с {nickname}` for participants when visible.
- User cannot simultaneously participate in whisper and public glade chat.

## Edge Cases & Failure Modes
- Target is not in glade: whisper creation fails.
- Existing active whisper blocks a second one.
- Admin search/read and moderator case access must be auditable with sensitive redaction; audit must not store raw query/hash/content.

## Verification Targets
- Endpoint map: `/whispers`, `/whispers/{whisper_id}/messages`, `/whispers/{whisper_id}/end`.
- Errors: `WHISPER_TARGET_NOT_IN_GLADE`, `WHISPER_ALREADY_ACTIVE`, `WHISPER_ACCESS_DENIED`.

## Test Strategy Pointers
- Integration tests for proximity, single active whisper and access control.
- Security tests for normal-user content isolation.
