# TASK-MB-REVIEW S-02 Final Report Docs 01

## Scope

- Reviewer: S-02 Scope/RTM fresh-context review.
- Reviewed docs: `.memory-bank/requirements.md`, `.memory-bank/epics/*`, `.memory-bank/features/*`, `.memory-bank/testing/index.md`, `doc/PRD.md`, `doc/EndpointMap.md`, `doc/BRIEF.md`, `doc/GLOSSARY.md`, `.protocols/PRD-BOOTSTRAP/decision-log.md`.
- Focus: REQ -> Epic -> Feature -> Test coverage, missing links, mismatched IDs, and representation of EndpointMap/PRD bootstrap inputs.

## Summary

The bootstrap decomposition is directionally coherent: all 24 REQ rows have RTM entries, EP-001..EP-005 exist and are linked from indexes, FT-001..FT-016 exist and each feature has an `epic` frontmatter link plus verification/test pointers. EndpointMap sections are mostly represented through corresponding feature files, and global concerns such as `operation_id`, `OutboxEvent`, SSE, error envelope and sensitive logging are present in requirements/testing.

However, the RTM is not yet safe to drive implementation. Several PRD/EndpointMap inputs either have no explicit REQ row, are mapped to too narrow a feature set, or lack test coverage granular enough to prevent drift.

## Findings

### P1: PRD onboarding requires the starting `Бродяга` skill state, but RTM/FT coverage omits it

- Evidence: `doc/PRD.md:124` requires new characters to receive `main_skill_set = wanderer`, `current_skill_set = wanderer`, `skill_set_choice_state = provisional`; `doc/PRD.md:152` lists it as onboarding acceptance criteria.
- Current MB coverage: `.memory-bank/requirements.md:19` covers onboarding profile/gender/geo/status, but no REQ covers starting skill state. `.memory-bank/features/FT-001-account-and-character-onboarding.md:17-23` omits the `Бродяга` acceptance criterion. `.memory-bank/testing/index.md:17-21` has no validation target for initial skill state.
- Risk: implementation can satisfy REQ-003/FT-001 while silently skipping a PRD acceptance criterion and data-model bootstrap state.
- Required fix: add a REQ or extend REQ-003 to include initial `wanderer/provisional` skill state; update RTM test target and FT-001 acceptance/test pointers.

### P1: Admin chat history/search from PRD and EndpointMap is not traced into REQ/FT coverage

- Evidence: `doc/PRD.md:289-290` requires text history storage with fast admin search; `doc/PRD.md:999` repeats this as an NFR; `doc/PRD.md:1028-1029` requires indexed text history and flags deleted-chat retention as detailed spec; `doc/EndpointMap.md:573` defines `GET /admin/chat-search?q=...`.
- Current MB coverage: `.memory-bank/requirements.md:18-40` has no explicit REQ for searchable chat history/admin chat search. `.memory-bank/features/FT-005-glade-chat.md:31-33`, `.memory-bank/features/FT-012-moderation-and-safety.md:29-31`, and `.memory-bank/features/FT-013-admin-geo-and-roles.md:29-31` do not list `/admin/chat-search` or the admin search behavior. The decision log keeps admin chat-log browsing open, but the EndpointMap already contains the endpoint.
- Risk: teams can implement chat, moderation and admin slices without the search/indexing boundary, or implement it ad hoc in the wrong slice.
- Required fix: add a requirement or explicit open-placeholder RTM row for admin chat history/search, link it to the owning feature(s), and decide whether `/admin/chat-search` belongs to FT-012, FT-013, FT-005, or a separate detailed spec before implementation.

### P1: REQ-018 maps Web Admin too narrowly and misses cross-feature ownership

- Evidence: `.memory-bank/requirements.md:34` defines REQ-018 as account/character review, roles, reports, blocks, geo-zone management, family review and admin-only character changes. Its RTM row maps only to `EP-005 | FT-013` at `.memory-bank/requirements.md:69`.
- Related feature split: geo admin endpoints are covered by `.memory-bank/features/FT-004-geo-zones-and-spots.md:29-31`; reports/blocks/moderator report context are covered by `.memory-bank/features/FT-012-moderation-and-safety.md:29-31`; FT-013 covers roles/geo/admin-only character changes at `.memory-bank/features/FT-013-admin-geo-and-roles.md:11-22`.
- Risk: the RTM hides required cross-slice integration and may leave reports/blocks/geo/family review out of admin acceptance tests.
- Required fix: split REQ-018 into narrower admin requirements or map it to `FT-004, FT-012, FT-013` and any family-review feature/contract needed for admin family visibility.

### P2: Character settings/location update preferences are present in PRD/EndpointMap but not explicit in REQ/FT acceptance

- Evidence: `doc/PRD.md:184-190` defines active update frequency choices, default, background interval and offline marker duration; `doc/EndpointMap.md:132` and `doc/EndpointMap.md:143` define `/characters/me/settings`; `doc/EndpointMap.md:186-194` repeats the defaults.
- Current MB coverage: `.memory-bank/features/FT-002-map-presence.md:31` mentions defaults only under verification targets, not acceptance criteria. `.memory-bank/requirements.md:17-40` has no REQ for user-configurable location update/offline visibility settings.
- Risk: settings endpoints may be generated from EndpointMap but not tested against product behavior or onboarding/map expectations.
- Required fix: add explicit acceptance/test coverage for `CharacterSettings`, including allowed active intervals, default values, background target and offline marker range.

### P2: EndpointMap global mutation contract is represented only as a broad RTM row

- Evidence: `doc/EndpointMap.md:38-50` lists important mutation categories requiring `operation_id`; `.memory-bank/requirements.md:37` creates REQ-021 and `.memory-bank/requirements.md:72` maps it broadly to `EP-001..EP-005 | FT-001..FT-015`.
- Current MB coverage: only some feature files mention idempotency directly, for example `.memory-bank/features/FT-010-family-governance.md:27`; many mutation-heavy features list endpoints but do not state `operation_id`/Outbox verification locally.
- Risk: broad RTM coverage is easy to satisfy with one generic test while individual mutation endpoints drift.
- Required fix: keep REQ-021 as global, but add per-feature verification pointers or a contract checklist enumerating mutation endpoints from EndpointMap that require `operation_id` and `OutboxEvent`.

### P2: FT-016 is valid from EndpointMap/NFRs, but PRD vertical-slice list does not name it

- Evidence: `.memory-bank/requirements.md:73-74` references `FT-016`; `.memory-bank/features/index.md:30-31` and `.memory-bank/features/FT-016-realtime-sse.md:1-34` define it. `doc/EndpointMap.md:657-696` defines realtime-sse endpoints and errors. `doc/PRD.md:1104-1195` lists 15 proposed vertical slices and does not name a `realtime-sse` slice, while PRD NFRs still require SSE at `doc/PRD.md:981-988` and `doc/PRD.md:994-995`.
- Risk: not a broken ID, but the source rationale should say FT-016 was extracted from EndpointMap/NFRs rather than PRD section 15 to avoid perceived mismatch in later reviews.
- Required fix: add a note in FT-016 or requirements RTM that `FT-016` derives from EndpointMap section 15 and PRD realtime/NFR sections, not from the PRD vertical-slice list.

## Coverage Notes

- REQ IDs are contiguous `REQ-001..REQ-024`; EP IDs are contiguous `EP-001..EP-005`; FT IDs are contiguous `FT-001..FT-016`.
- Every RTM row references an existing EP/FT ID. No dangling EP/FT file references were found in the reviewed set.
- Test labels exist for every RTM row, but several are high-level placeholders rather than actionable coverage for EndpointMap-level contracts.
- EndpointMap sections `account-and-character-onboarding`, `map-presence`, `geo-zones-and-spots`, `glade-chat`, `whisper-chat`, `district-chat`, `friendship`, `family-foundation-and-governance`, `congress-chat`, `moderation-and-safety`, `local-minigame-foundation`, `telegram-notifications`, and `realtime-sse` are represented by feature docs.
- Common API concerns are represented by REQ-021, REQ-022, REQ-023 and testing strategy, but need stronger per-endpoint traceability before implementation.

## Recommended Fix List

1. Add/extend REQ coverage for starting `wanderer/provisional` skill state and update FT-001 tests.
2. Add an explicit RTM row for admin chat search/history or mark it as a blocked open detailed spec linked to EndpointMap `/admin/chat-search`.
3. Split or broaden REQ-018 mapping to include FT-004, FT-012, FT-013 and family-review coverage.
4. Add REQ/FT acceptance coverage for `/characters/me/settings` and location/offline visibility settings.
5. Add a per-feature contract checklist for `operation_id`, `OutboxEvent`, error envelope and mutation endpoint coverage.
6. Annotate FT-016 source derivation from EndpointMap/NFRs to explain why it has no PRD section-15 vertical-slice counterpart.

VERDICT: REJECT
