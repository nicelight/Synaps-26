---
description: Wave W2 communication, social graph and family task cards for Synaps MVP backlog.
status: draft
---
# W2 Communication, Social Graph And Families

## Scheduler Refresh 10
- `TASK-FT005-004`, `TASK-FT006-003` and `TASK-FT011-002` are confirmed `done` with implementation gates and red-verification `semantic-pass`; the previous admin/moderation operational-access blockers are closed by implementation evidence.
- W2 has no ready, planned, blocked or in-progress cards remaining.

## Scheduler Refresh 09
- Ready queue currently contains no tasks.
- `TASK-FT009-003` is `done` with full task-card verification PASS and red-verification R2 PASS.
- `TASK-FT010-001` is `done` with backend command/domain/audit semantics, idempotency, EventPayloadSpec and red-verification R2 PASS evidence.
- `TASK-FT010-002` is `done` as the completed Family Governance UI scope with verification PASS and red-verification PASS; the original backend command/audit card drift is recorded in `.protocols/TASK-FT010-002/context.md` and must not be used to promote audit/downstream work beyond satisfied acceptance.
- `TASK-FT010-003` is closed as `done` for scheduler hygiene because its UI acceptance was satisfied by `TASK-FT010-002`; no separate runtime execution is required unless a future explicit split defines remaining endpoint/apply-decision work.
- Superseded by `TASK-ADMIN-CHAT-SEARCH-DECISION`: the prior admin/moderation scoped-access blockers for `TASK-FT005-004`, `TASK-FT006-003` and `TASK-FT011-002` are resolved.

## Decision Refresh TASK-ADMIN-CHAT-SEARCH-DECISION
- `TASK-FT005-004`, `TASK-FT006-003` and `TASK-FT011-002` are promoted to `ready` because the user decision defines admin chat search/read and moderator report/case-grant access rules.
- Admin can search/read retained `glade`, `whisper`, `district` and `congress` content through allowlisted reason, non-empty case-insensitive query, max `20` matches, `10` before/`10` after context, sensitive redaction and audit without raw query/hash/content.
- Moderator read remains report/case-grant-only.


### TASK-FT005-001 — Glade Visibility And Participants
- TASK-ID: TASK-FT005-001
- Status: done
- Wave: W2
- Feature: FT-005
- REQs: REQ-009
- Depends on: TASK-FT002-001, TASK-W0-002
- Touched files: `backend/src/slices/glade-chat/domain/**`, `backend/src/slices/glade-chat/application/**`, `tests/glade-chat/**`
- Tests: `50 m` visibility, participant retained access, leader/guard assignment
- Verify: user in any participant glade can read, participant keeps access after leaving
- Docs: `.memory-bank/tasks/plans/IMPL-FT-005.md`, `.memory-bank/changelog.md`

### TASK-FT005-002 — Glade Messaging And Lifecycle
- TASK-ID: TASK-FT005-002
- Status: done
- Wave: W2
- Feature: FT-005
- REQs: REQ-009, REQ-021
- Depends on: TASK-FT005-001, TASK-W0-008
- Touched files: `backend/src/slices/glade-chat/**`, `backend/src/platform/outbox/**`, `tests/glade-chat/**`
- Tests: first message join, `4096` limit, media TTL, close prompt, pin limit, idempotency
- Verify: inactive chat prompts after `5` minutes and closes after `1` minute without response
- Docs: `.memory-bank/tasks/plans/IMPL-FT-005.md`, `.memory-bank/changelog.md`

### TASK-FT005-003 — Glade Chat UI
- TASK-ID: TASK-FT005-003
- Status: done
- Wave: W2
- Feature: FT-005
- REQs: REQ-009
- Depends on: TASK-FT005-002, TASK-FT002-003, TASK-W0-003
- Touched files: `frontend/src/features/glade-chat/**`, `frontend/src/features/map/**`, `tests/e2e/glade-chat/**`
- Tests: first message, second-user activation, midpoint marker, translucent collapse/reopen e2e
- Verify: conversation marker appears and collapsed chat reopens from marker
- Docs: `.memory-bank/tasks/plans/IMPL-FT-005.md`, `.memory-bank/changelog.md`

### TASK-FT005-004 — Glade Admin Search Integration
- TASK-ID: TASK-FT005-004
- Status: done
- Wave: W2
- Feature: FT-005
- REQs: REQ-009, REQ-026, REQ-027
- Depends on: TASK-W0-006, TASK-FT005-002
- Touched files: `backend/src/slices/glade-chat/infrastructure/**`, `backend/src/slices/admin-geo-and-roles/**`, `tests/security/chat-search/**`
- Tests: retention, redaction, audit and scoped search tests
- Verify: admin glade search enforces allowlisted reason, required query, max `20` matches, `10` before/`10` after context, redaction and audit without raw query/hash/content
- Result: implemented glade-specific adapters into the common admin chat search foundation and existing FT-012 case-grant retrieval; admin broad glade search inherits reason/query/retention/context/redaction/audit rules, moderator broad glade search remains denied, and case-grant glade context remains bounded.
- Docs: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/changelog.md`

### TASK-FT006-001 — Whisper Domain Rules
- TASK-ID: TASK-FT006-001
- Status: done
- Wave: W2
- Feature: FT-006
- REQs: REQ-010
- Depends on: TASK-FT002-001, TASK-W0-002
- Touched files: `backend/src/slices/whisper-chat/domain/**`, `backend/src/slices/whisper-chat/application/**`, `tests/whisper-chat/**`
- Tests: target in glade, one active whisper, cannot combine whisper with public glade chat
- Verify: second active whisper returns `WHISPER_ALREADY_ACTIVE`
- Docs: `.memory-bank/tasks/plans/IMPL-FT-006.md`, `.memory-bank/changelog.md`

### TASK-FT006-002 — Whisper Messaging And UI
- TASK-ID: TASK-FT006-002
- Status: done
- Wave: W2
- Feature: FT-006
- REQs: REQ-010, REQ-021
- Depends on: TASK-FT006-001, TASK-W0-008, TASK-W0-003
- Touched files: `backend/src/slices/whisper-chat/**`, `frontend/src/features/whisper-chat/**`, `tests/e2e/whisper-chat/**`
- Tests: participant-only messages, end flow, map text `беседует с {nickname}`
- Verify: normal users cannot access чужой whisper content
- Docs: `.memory-bank/tasks/plans/IMPL-FT-006.md`, `.memory-bank/changelog.md`

### TASK-FT006-003 — Whisper Moderator Case Access
- TASK-ID: TASK-FT006-003
- Status: done
- Wave: W2
- Feature: FT-006
- REQs: REQ-010, REQ-017, REQ-026, REQ-027
- Depends on: TASK-W0-006, TASK-FT006-002, TASK-FT012-003
- Touched files: `backend/src/slices/whisper-chat/application/**`, `backend/src/slices/moderation-and-safety/**`, `tests/security/whisper-access/**`
- Tests: case grant, break-glass audit, direct lookup denial
- Verify: admin can search/read retained whisper content only through constrained audited admin search, and moderator cannot inspect whisper without case grant or break-glass record
- Result: implemented whisper-specific adapters into the common admin chat search foundation and existing FT-012 case-grant retrieval; admin broad whisper search inherits reason/query/retention/context/redaction/audit rules, moderator broad whisper search remains denied, and normal user participant-only privacy remains unchanged.
- Docs: `.memory-bank/runbooks/moderation-case-access.md`, `.memory-bank/changelog.md`

### TASK-FT007-001 — District Chat Domain
- TASK-ID: TASK-FT007-001
- Status: done
- Wave: W2
- Feature: FT-007
- REQs: REQ-011
- Depends on: TASK-FT004-001, TASK-W0-002
- Touched files: `backend/src/slices/district-chat/domain/**`, `backend/src/db/migrations/**`, `tests/district-chat/**`
- Tests: persistent district chat creation and data ownership tests
- Verify: every active district has a persistent district chat
- Docs: `.memory-bank/tasks/plans/IMPL-FT-007.md`, `.memory-bank/changelog.md`

### TASK-FT007-002 — District Write Access
- TASK-ID: TASK-FT007-002
- Status: done
- Wave: W2
- Feature: FT-007
- REQs: REQ-011, REQ-021, REQ-023
- Depends on: TASK-FT007-001, TASK-FT002-001, TASK-W0-008
- Touched files: `backend/src/slices/district-chat/application/**`, `backend/src/slices/district-chat/presentation/**`, `tests/district-chat/**`
- Tests: containment, stale location denial, boundary accuracy, idempotent send
- Verify: leaving district removes write permission
- Docs: `.memory-bank/tasks/plans/IMPL-FT-007.md`, `.memory-bank/changelog.md`

### TASK-FT007-003 — District Chat UI
- TASK-ID: TASK-FT007-003
- Status: done
- Wave: W2
- Feature: FT-007
- REQs: REQ-011
- Depends on: TASK-FT007-002, TASK-W0-003
- Touched files: `frontend/src/features/district-chat/**`, `tests/e2e/district-chat/**`
- Tests: write allowed inside district and blocked after leaving e2e
- Verify: user can keep district chat alongside local chat mode
- Docs: `.memory-bank/tasks/plans/IMPL-FT-007.md`, `.memory-bank/changelog.md`

### TASK-FT008-001 — Friendship Progress
- TASK-ID: TASK-FT008-001
- Status: done
- Wave: W2
- Feature: FT-008
- REQs: REQ-013
- Depends on: TASK-FT005-002, TASK-W0-002
- Touched files: `backend/src/slices/friendship/domain/**`, `backend/src/slices/friendship/application/**`, `tests/friendship/**`
- Tests: same-chat progress and `10` messages each counters
- Verify: friend button remains locked until both progress conditions pass
- Docs: `.memory-bank/tasks/plans/IMPL-FT-008.md`, `.memory-bank/changelog.md`

### TASK-FT008-002 — Friendship Handshake Confirmation
- TASK-ID: TASK-FT008-002
- Status: done
- Wave: W2
- Feature: FT-008
- REQs: REQ-013, REQ-021
- Depends on: TASK-FT008-001, TASK-FT002-001, TASK-W0-008
- Touched files: `backend/src/slices/friendship/**`, `tests/friendship/**`
- Tests: `5 m` distance, `10 sec` freshness, 5/10 second windows, idempotent confirm, expiry
- Verify: friendship is not created without both confirmation conditions
- Docs: `.memory-bank/tasks/plans/IMPL-FT-008.md`, `.memory-bank/changelog.md`

### TASK-FT008-003 — Friendship UI And Admin Removal Hook
- TASK-ID: TASK-FT008-003
- Status: done
- Wave: W2
- Feature: FT-008
- REQs: REQ-013, REQ-018
- Depends on: TASK-FT008-002, TASK-W0-003
- Touched files: `frontend/src/features/friendship/**`, `backend/src/slices/friendship/presentation/**`, `tests/e2e/friendship/**`
- Tests: friend button UX, timeout messaging, non-premium removal denial
- Verify: non-premium user cannot self-remove friend without admin path
- Docs: `.memory-bank/tasks/plans/IMPL-FT-008.md`, `.memory-bank/changelog.md`

### TASK-FT009-001 — Family Creation Domain
- TASK-ID: TASK-FT009-001
- Status: done
- Wave: W2
- Feature: FT-009
- REQs: REQ-014
- Depends on: TASK-W0-009, TASK-FT008-003, TASK-FT002-001
- Touched files: `backend/src/slices/family-foundation/domain/**`, `backend/src/db/migrations/**`, `tests/family-foundation/**`
- Tests: exactly `5` founders, all `10` friendships, name/tag validation, location threshold
- Verify: incomplete full mesh cannot create family
- Docs: `.memory-bank/tasks/plans/IMPL-FT-009.md`, `.memory-bank/changelog.md`

### TASK-FT009-002 — Family Invites And Leave Flow
- TASK-ID: TASK-FT009-002
- Status: done
- Wave: W2
- Feature: FT-009
- REQs: REQ-014, REQ-021
- Depends on: TASK-FT009-001, TASK-W0-008
- Touched files: `backend/src/slices/family-foundation/**`, `tests/family-foundation/**`
- Tests: invite permissions, `7` day leave request, cancel, completion, idempotency
- Verify: leave countdown changes membership only after completion
- Docs: `.memory-bank/tasks/plans/IMPL-FT-009.md`, `.memory-bank/changelog.md`

### TASK-FT009-003 — Family UI And System Seed
- TASK-ID: TASK-FT009-003
- Status: done
- Wave: W2
- Feature: FT-009
- REQs: REQ-014
- Depends on: TASK-FT009-002, TASK-W0-003
- Touched files: `frontend/src/features/family/**`, `backend/src/db/seeds/**`, `tests/e2e/family/**`
- Tests: system family seed, family creation UI and leave flow e2e
- Verify: `Государство` seed exists and new MVP family uses `white`
- Docs: `.memory-bank/tasks/plans/IMPL-FT-009.md`, `.memory-bank/changelog.md`

### TASK-FT010-001 — Family Vote Domain
- TASK-ID: TASK-FT010-001
- Status: done
- Wave: W2
- Feature: FT-010
- REQs: REQ-015
- Depends on: TASK-FT009-001, TASK-W0-002
- Touched files: `backend/src/slices/family-governance/domain/**`, `backend/src/db/migrations/**`, `tests/family-governance/**`
- Tests: `4 of 5`, `3 of 5`, elder removal and blocked council thresholds
- Verify: invalid council blocks new decisions
- Docs: `.memory-bank/tasks/plans/IMPL-FT-010.md`, `.memory-bank/changelog.md`

### TASK-FT010-002 — Family Governance UI
- TASK-ID: TASK-FT010-002
- Status: done
- Wave: W2
- Feature: FT-010
- REQs: REQ-015, REQ-021
- Depends on: TASK-FT010-001, TASK-W0-008
- Touched files: `frontend/src/features/family-governance/**`, `tests/e2e/family-governance/**`
- Tests: elder-only governance UI, blocked council copy, terminal vote history, safe ballot payload and privacy/static exclusions
- Verify: users can see family decision state and cast ballots through an injected client using `operation_id` only
- Docs: `.memory-bank/tasks/plans/IMPL-FT-010.md`, `.memory-bank/changelog.md`
- Execution note: completed as explicit Family Governance UI scope only. Backend command/domain/audit semantics are credited to `TASK-FT010-001`; this card must not be used as standalone evidence for new backend audit/downstream readiness.

### TASK-FT010-003 — Governance UI
- TASK-ID: TASK-FT010-003
- Status: done
- Wave: W2
- Feature: FT-010
- REQs: REQ-015
- Depends on: TASK-FT010-002, TASK-W0-003
- Touched files: `frontend/src/features/family-governance/**`, `tests/e2e/family-governance/**`
- Tests: elder voting UI, blocked council UI and decision history e2e
- Verify: users can see auditable family decision history
- Docs: `.memory-bank/tasks/plans/IMPL-FT-010.md`, `.memory-bank/changelog.md`
- Resolution note: duplicate UI card satisfied by `TASK-FT010-002` Family Governance UI PASS/red-verification PASS. Do not re-run as a separate task unless future specs split remaining endpoint/apply-decision behavior into a new card.

### TASK-FT011-001 — Congress Chat Access And Messages
- TASK-ID: TASK-FT011-001
- Status: done
- Wave: W2
- Feature: FT-011
- REQs: REQ-016, REQ-021
- Depends on: TASK-FT009-001, TASK-W0-008
- Touched files: `backend/src/slices/congress-chat/**`, `backend/src/db/migrations/**`, `frontend/src/features/congress-chat/**`, `tests/congress-chat/**`
- Tests: member access, non-member denial, leave revocation, persistent history
- Verify: user keeps access only while active family member
- Docs: `.memory-bank/tasks/plans/IMPL-FT-011.md`, `.memory-bank/changelog.md`

### TASK-FT011-002 — Congress Operational Access Hook
- TASK-ID: TASK-FT011-002
- Status: done
- Wave: W2
- Feature: FT-011
- REQs: REQ-016, REQ-026, REQ-027
- Depends on: TASK-W0-006, TASK-FT011-001
- Touched files: `backend/src/slices/congress-chat/application/**`, `tests/security/congress-access/**`
- Tests: admin/moderator case grant access and nonmember denial
- Verify: admin can search/read retained congress content only through constrained audited admin search, and moderator access follows report/case-grant rules only
- Docs: `.memory-bank/contracts/security-and-platform.md`, `.memory-bank/changelog.md`
- Result: implemented congress-specific adapters into the common admin chat search foundation and existing FT-012 case-grant retrieval; admin broad congress search inherits reason/query/retention/context/redaction/audit rules, moderator broad congress search remains denied, case-grant congress context remains bounded, and active elder normal access remains unchanged.

