---
description: Adversarial semantic/security verification report for TASK-FT009-002 Family Invites And Leave Flow.
status: final
---
# TASK-FT009-002 Red Verification Report

## Semantic Verdict
- semantic-fail

## Scope Checked
- Specs/contracts: FT-009, EP-004, REQ-014/REQ-021, security/platform `family.*` EventPayloadSpec, mutation contract, data-model contract, state-machine baseline and EndpointMap family commands.
- Code/tests: `family-foundation` domain/application, migration `0007_family_foundation`, family unit/integration/EventPayloadSpec tests and migration smoke tests.
- Owning slice: `family-foundation`; contour: User; touched layers: domain, application, infrastructure migration/tests. Shared extraction remains unjustified.

## Findings
- HIGH: Removed elders cannot actually complete the specified leave path at the DB boundary. Domain `requestFamilyLeave` blocks only `activeElder.state === "active"` (`backend/src/slices/family-foundation/domain/family-membership.ts:131-149`), which matches the requirement that active elders must be removed first. The migration trigger then blocks any `family_members.state` change away from `active` if any `family_elders` row exists for that character, without filtering `family_elders.state = 'active'` (`backend/src/db/migrations/0007_family_foundation.ts:88-128`). Because the schema models removed elders as retained rows with `state = 'removed'`/`removed_at` (`:34-45`), a member removed from council remains unable to enter `leave_requested` or `left`. This breaks FT-009/EP-004 leave flow and will conflict with FT-010 council-removal semantics.
- HIGH: Persistence does not enforce one current family membership per character. `family_members` only has `UNIQUE (family_id, character_id)` (`backend/src/db/migrations/0007_family_foundation.ts:19-33`), while PRD says `Character -> Family` is many-to-one through current family plus membership history (`doc/PRD.md:942`) and FT-009 invite acceptance must not add existing active/leaving members. The domain can reject an `invitedMember` if the application supplies it (`backend/src/slices/family-foundation/domain/family-membership.ts:86-95`, `:188-192`), but concurrent or faulty persistence can still create active/leave_requested rows in multiple families for the same character. That is a durable data invariant, not only an application convenience check.
- MEDIUM: `family_invites` lacks durable uniqueness and lifecycle constraints for pending invites. The domain rejects a supplied pending `existingInvite` (`backend/src/slices/family-foundation/domain/family-membership.ts:65-67`), but the table has no partial unique constraint for `(family_id, invited_character_id) WHERE state = 'pending'` and no same-family/current-member guard for `invited_by_character_id` (`backend/src/db/migrations/0007_family_foundation.ts:46-58`). Races can produce duplicate pending invites, and DB state can contain terminal invites without `responded_at` because the check only says `responded_at IS NULL OR state IN (...)` (`:56-58`).
- LOW: Reject/expire command wrappers emit `family.invite_created` drafts with rejected/expired states (`backend/src/slices/family-foundation/application/family-membership-command.ts:165-204`, `family-events.ts:115-133`). This follows the current narrow EventPayloadSpec event list, but semantically overloads a creation event for answer/expiry transitions. It is not a leak, but it can mislead downstream notification/SSE adapters unless a later contract explicitly treats `family.invite_created.state` as a generic invite-state event.

## Checks That Passed
- Non-elder invite denial exists in domain/application tests and domain requires both active member and active elder records for inviter authority.
- Accept/reject authority is restricted to `invitedCharacterId`; expired invite acceptance is blocked by `currentInviteState`.
- Leave countdown boundary is not off-by-one in domain: completion is allowed at `leaveAfter`, cancel is denied at or after `leaveAfter`.
- `operation_id` hashing avoids mutable server-derived eligibility/read-model state in the request fingerprint, consistent with mutation contract.
- `family.*` outbox drafts avoid location proof, account ids, Telegram/auth data and exact-coordinate fields; self/family topic authorization helpers deny unrelated subscribers.
- No governance, congress, UI, admin or broad shared-business scope creep was found in runtime code.

## Hidden Assumptions
- Application repositories will always fetch authoritative current membership, elder and pending-invite state before calling domain helpers.
- No two invite/accept transactions for the same character can race without DB constraints.
- Future FT-010 elder removal will either delete elder rows or adjust the family-member preservation trigger. The current schema strongly suggests retained removed rows, so this assumption is unsafe.

## Cross-Boundary Impact
- `family-governance` depends on valid council composition and retained elder history; the current trigger couples removed-elder history to active-member immutability and can deadlock FT-009 leave flow after a valid FT-010 removal.
- `congress-chat` and status-selection family gates can observe inconsistent active memberships if duplicate current memberships are inserted.
- Realtime/Telegram adapters could misinterpret rejected/expired invite transitions as newly created invites due overloaded event type.

## Operational Concerns
- The missing DB uniqueness constraints create race-sensitive bugs that unit tests with in-memory records cannot expose.
- Migration smoke tests assert table/trigger presence but do not assert the semantic shape of active-member uniqueness, pending-invite uniqueness or removed-elder leave compatibility.

## How This Could Still Be Wrong
- If future implementation deletes `family_elders` rows instead of marking them `removed`, the first finding is reduced. That would conflict with the current `state/removed_at` schema shape and governance audit expectations, so it should be specified explicitly before relying on it.

## Counterproposal / Escalation Path
- Add a follow-up semantic-fix task before downstream FT-010/FT-011 work.
- Fix DB trigger to block leave only for active elder rows, while preserving same-family active-member requirement for active elder rows.
- Add partial unique constraints/indexes for one current membership per character and one pending invite per family/character, plus invite lifecycle checks for terminal `responded_at`.
- Add migration tests that fail on removed-elder leave blockage and duplicate active/pending states.
