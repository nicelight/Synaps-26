---
description: Decision log и open questions для /prd bootstrap Synaps MVP.
status: archived
---
# PRD Bootstrap Decision Log

## Decisions
- D-001: Use `doc/PRD.md`, `doc/BRIEF.md`, `doc/GLOSSARY.md`, and `doc/EndpointMap.md` as source inputs for the initial Memory Bank L1-L3 layer.
- D-002: Keep generated epics and features in `draft` until open questions affecting implementation are closed.
- D-003: Model L2 epics around MVP milestones, while L3 features follow vertical slices from PRD section 15 and EndpointMap sections.
- D-004: Added `doc/ARCHITECTURE.md` as canonical draft architecture source after mb-review identified the gap.

## Assumptions
- A-001: Open questions in PRD section 19 are non-blocking for creating draft product, requirements, epics and features.
- A-002: `EndpointMap.md` is a contract skeleton, not a replacement for detailed slice specs.
- A-003: Telegram background location behavior requires later implementation research but does not block the product decomposition.

## Open Questions
1. Is a dedicated admin UI for chat-log browsing required, or is report-context access enough for MVP?
2. What exact Telegram bot notification list is mandatory for MVP?
3. What is the mobile UX for family congress and family voting entry points?
4. What exact retention behavior is required for text history after leader-deleted conversations?
5. What real Telegram/WebView limitations apply to background location on target devices?
6. Which concrete mini-game definitions are first after the MVP foundation?

## Question Round 1 Summary
- The current source set gives enough detail for draft specs across onboarding, map presence, local chat, social graph, families, moderation, admin, mini-game foundation, realtime and notifications.
- Blocking implementation details remain for admin chat search UX, bot notification list, deleted-chat retention, Telegram background location and mini-game definitions.
