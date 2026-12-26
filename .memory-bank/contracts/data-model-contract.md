---
description: Persistence ownership, aggregate boundaries and cross-slice data access contract for Synaps MVP.
status: draft
source_of_truth:
  - .memory-bank/prd.md
  - .memory-bank/glossary.md
  - doc/ARCHITECTURE.md
---
# Data Model Contract

## Principles
- Tables/entities are owned by one slice even when other slices read them.
- Another slice must not mutate owned state directly.
- Read models may denormalize safe public fields when needed for map, admin or realtime queries.
- Sensitive fields require explicit redaction at API/SSE/audit boundaries.

## Aggregate Ownership
| Aggregate / Entity | Owning slice | Notes |
|---|---|---|
| Account | `account-and-character-onboarding` | roles live on Account but admin changes go through admin slice contract |
| Character, CharacterSettings, CharacterSkillState, CharacterLifecycle, CharacterProgress | `account-and-character-onboarding` | map/social slices read safe character identity; lifecycle/progress are MVP foundation fields |
| CharacterSkill, CharacterReputation, CharacterReputationEvent | `account-and-character-onboarding` as foundation-only records | advanced skills/reputation are out of MVP behavior scope until later specs |
| CharacterSocialState, StatusTopic, StatusPreset | `status-selection` with character social read model | family id/friend count may be read from family/friendship |
| CharacterLocation, LocationReportRecent, LocationAnomalyEvent, CharacterTrustState | `map-presence` | exact data is sensitive |
| City, GeoZone, District, Spot | `geo-zones-and-spots` | DistrictChat reads district containment, does not own geometry |
| GladeChat, GladeChatParticipant, ChatMessage(glade) | `glade-chat` | ChatMessage storage may be shared infrastructure but ownership is by chat type |
| WhisperChat, ChatMessage(whisper) | `whisper-chat` | admin search/read through approved chat search; moderator access remains case-bound only |
| DistrictChat, ChatMessage(district) | `district-chat` | persistent district history |
| Friendship, FriendshipProgress | `friendship` | family reads established graph |
| Family, FamilyMember, FamilyElder | `family-foundation` | governance reads council composition |
| FamilyVote | `family-governance` | decision history belongs here |
| CongressChat, ChatMessage(congress) | `congress-chat` | access based on active family elder membership |
| Report, CharacterBlock | `moderation-and-safety` | report context grants audited |
| MiniGameDefinition, MiniGameRoom, MiniGameParticipant, MiniGameSession | `local-minigame-foundation` | no gameplay rewards in MVP |
| OperationLog, AuditEvent, OutboxEvent | platform/shared infrastructure | payloads follow security contract |

## Cross-Slice Reads
- Map presence may read status text, public profile summary, family tag and safe chat preview.
- Friendship may read glade-chat message counts, not mutate chat messages.
- Family foundation may read friendship established edges, not mutate friendships.
- District chat may read district containment from geo-zones, not mutate GeoZone.
- Realtime may read outbox and authorized read models, not evaluate domain rules.

## Cross-Slice Schema Coupling
- `district_chat` persistence may require a boundary-enabling constraint on the geo-owned `districts` table so `DistrictChat` can reference the exact `(district_id, geo_zone_id)` district identity without accepting spot or mismatched GeoZone rows.
- Any migration that alters geo-owned tables for this invariant MUST declare both `district-chat` and `geo-zones-and-spots` ownership metadata and document that it does not mutate GeoZone/District business state.
- `district_chats` inserts/retargeting MUST be guarded at the persistence boundary so a new chat can only be created for a `geo_zones.zone_kind = 'district'` row whose state is `active` at creation time; disabling a district later must not require deleting existing chat history.

## Migration Readiness
Before implementing a table, task must state:
- owning slice
- sensitive fields
- indexes needed for acceptance criteria
- retention/deletion behavior
- audit/outbox implications

## Platform Migration Foundation
- `TASK-W0-002` establishes the baseline migration foundation under `backend/src/db/**`.
- Baseline migration ownership is `platform`; it creates only shared infrastructure objects: `schema_migrations`, `operation_log`, and `outbox_events`.
- `operation_log` supports the idempotency contract and keeps request hashes/result references, not sensitive request bodies.
- `outbox_events` is durable infrastructure for same-transaction event recording; event payloads still require per-event allowlists from the security/platform contract before product slices emit events.
- `0012_platform_durable_runtime_stores` adds durable runtime-store shape for `auth_sessions`, Telegram webhook update high-watermark (`telegram_update_dedup`), and outbox delivery metadata columns while keeping runtime pool wiring explicit and separate from default in-memory test stores.
- Slice-specific domain tables MUST be introduced by their owning feature tasks and must name owning slice, sensitive fields, indexes, retention and audit/outbox implications.
