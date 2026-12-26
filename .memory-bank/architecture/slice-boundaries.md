---
description: Ownership, contours, dependencies and allowed cross-slice calls for Synaps MVP vertical slices.
status: draft
source_of_truth:
  - doc/ARCHITECTURE.md
  - .memory-bank/prd.md
  - doc/EndpointMap.md
---
# Slice Boundaries

## Rules
- Each task MUST name exactly one owning slice unless it is explicitly a contract/integration task.
- A feature task should touch only 1-2 layers where possible.
- Cross-slice data reads must use query contracts or read models, not direct mutation of another slice's domain state.
- Cross-slice writes must happen through application commands owned by the target slice.
- Shared code is limited to platform primitives named in `doc/ARCHITECTURE.md`.

## Slice Ownership Matrix
| Slice | Owns | May read | Must not own |
|---|---|---|---|
| `account-and-character-onboarding` | Account, Character identity, profile, gender lock, geo consent, initial skill state | status presets, character settings defaults | map visibility, chat membership, family state |
| `status-selection` | StatusTopic, StatusPreset, current/custom status rules | family membership, friend count | friendship creation, family lifecycle |
| `map-presence` | CharacterLocation, location reports, location state, visibility, map character query | status, family public summary, active chat preview | chat message storage, district/spot ownership |
| `geo-zones-and-spots` | City, GeoZone, District, Spot domain invariants and user-visible geo behavior | presence for distance-dependent spot details, admin geo commands for validation | district chat messages, glade computation, admin UI orchestration |
| `glade-chat` | GladeChat, participants, messages, pin/private/close prompt, media TTL | presence verified location, moderation contract | friendship state, district chat, whisper state |
| `whisper-chat` | WhisperChat, whisper messages, active whisper constraints | presence verified location, moderation case grants | public glade chat membership |
| `district-chat` | DistrictChat and district messages | GeoZone district containment, presence verified location | District geometry/admin management |
| `friendship` | Friendship, FriendshipProgress, request/confirm windows | glade chat message counts, presence verified location | chat messages, family creation |
| `family-foundation` | Family, FamilyMember, FamilyElder seed/creation, leave request | friendship established graph, presence verified location | family votes, congress messages |
| `family-governance` | FamilyVote, elder decision rules | family members/elders | family chat messages |
| `congress-chat` | CongressChat and congress messages | active family, active membership and elder role | family votes or membership mutations |
| `moderation-and-safety` | Report, CharacterBlock, report context grants | chat metadata through case-bound contracts | broad chat browsing without grant |
| `admin-geo-and-roles` | admin role changes, admin-only character changes, admin geo mutations, geo markup UI and location lists | geo, reports, families via read/admin contracts | geo-domain invariants, user-facing geo/chat/family domain rules |
| `local-minigame-foundation` | MiniGameDefinition, Room, Participant, Session foundation | presence verified location, spot rules, trust level | gameplay rewards, datasets |
| `telegram-notifications` | Telegram webhook handling and outbound notification dispatch | event/outbox-safe payloads | domain decisions that trigger notifications |
| `realtime-sse` | SSE connection, cursor, topic filtering, viewport subscription as platform technical capability | outbox events, authorized read models | domain business rules or product domain ownership |

## Dependency Order
1. `account-and-character-onboarding`, `status-selection`, `geo-zones-and-spots`, `map-presence`.
2. `glade-chat`, `whisper-chat`, `district-chat`.
3. `friendship`.
4. `family-foundation`, `family-governance`, `congress-chat`.
5. `moderation-and-safety`, `admin-geo-and-roles`, `local-minigame-foundation`, `telegram-notifications`.
6. `realtime-sse` may be implemented as a platform/integration capability when at least one event-producing product slice exists.

## Integration Tasks
An integration task may touch multiple slices only when its goal is a boundary contract, read model, end-to-end flow, or platform concern. It must state:
- owning integration contour
- source and target slices
- allowed data crossing the boundary
- tests that prove no slice owns another slice's invariants
