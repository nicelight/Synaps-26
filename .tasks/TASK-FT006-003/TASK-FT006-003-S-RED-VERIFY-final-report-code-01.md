---
description: Adversarial security and semantic verification report for TASK-FT006-003.
status: final
---
# TASK-FT006-003 Red Verification Report

## SEMANTIC_VERDICT
- semantic-pass

## Scope Checked
- Owning slice: `whisper-chat`.
- Owning contour: Admin broad search remains in `admin-geo-and-roles`; moderator context remains in `moderation-and-safety` report/case-grant contour.
- Touched runtime surface reviewed: `backend/src/slices/whisper-chat/infrastructure/whisper-operational-access-adapter.ts`, `backend/src/slices/whisper-chat/index.ts`, `tests/security/whisper-access.test.mjs`, plus common admin search and moderation context foundations.
- Shared extraction: not introduced; the new code is a whisper-owned adapter to existing contracts.

## Hostile Hypotheses
- Admin broad whisper search could bypass common audited `/admin/chat-search`: not found. The whisper adapter only implements `AdminChatSearchRepository`; RBAC, reason allowlist, required query, match/context caps, retention, redaction and audit are enforced by `searchAdminChatMessages` and `handleAdminChatSearchRequest`.
- Moderator broad whisper search could be enabled by reusing the admin repository: not found. `admin.chat.search` requires `admin`/`super_admin`; moderator calls receive `ADMIN_ONLY`.
- Moderator case-grant whisper context could widen beyond the report: not found. Retrieval revalidates actor, role, open report, grant TTL, concrete `conversation_type`, concrete `conversation_id` in `grant.conversationIds`, time window and retention before returning messages.
- Normal user whisper privacy could be weakened: not found. `canAccessWhisperContent` remains participant-only and no new public whisper route/handler was added.
- Break-glass/public route bypass could be introduced: not found. No break-glass implementation or `/whispers` operational read route was added by this task.
- Raw media/location/auth data could leak: not found. Whisper adapter drops raw exact location/auth fields by interface mapping; common DTO redaction omits `verified_location`, Telegram init/session fields and expired media URL/body/preview.
- Participant spoofing could affect operational access: not found in the changed surface. Normal user participant access is still derived from `WhisperChatSummary` participants; staff operational paths use server-side actor/grant/RBAC objects, not caller-supplied participant claims.

## Cross-Boundary Impact
- The implementation preserves the intended boundary: `whisper-chat` owns whisper message adaptation, `admin-geo-and-roles` owns broad admin search policy, and `moderation-and-safety` owns case-grant context retrieval.
- No cross-slice mutation, broad shared business abstraction, realtime exposure or public API expansion was introduced.

## State/Data Consistency Concerns
- No DB migration/schema change was introduced.
- Search and context retrieval remain in-memory/adapter foundations; future durable whisper persistence must preserve the same retention, hold, redaction and audit rules.

## Operational Concerns
- Audit-before-return is covered by the existing admin search HTTP handler and moderation context HTTP handler foundations; the whisper task uses those foundations rather than creating a parallel access path.
- Residual assumption: production wiring must use the audited handlers or an equivalent audit commit boundary when exposing these application functions.

## Verification Evidence
- PASS: `npm run build`
- PASS: `node --test "tests/security/whisper-access.test.mjs" "tests/security/chat-search.test.mjs" "tests/security/moderation-access.test.mjs"`

## How This Could Still Be Wrong
- If future durable whisper storage adds fields not represented by `WhisperOperationalMessageRecord`, a raw field could bypass redaction unless adapter tests are extended.
- If a future caller invokes `searchAdminChatMessages` or `readModerationContextMessages` directly from an HTTP route and ignores audit drafts, it could recreate the prior FT-012 audit bypass. Current reviewed routes fail closed on audit commit failure.

## Counterproposal / Escalation
- No escalation required.
- Keep future whisper persistence and route work constrained to the same common audited admin search and case-grant moderation context surfaces.
