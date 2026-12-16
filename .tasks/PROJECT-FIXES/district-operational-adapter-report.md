# District Operational Adapter Report

## Scope
- Closed `bug_findings.md` item 10: `admin chat search` advertised `district`, but `district-chat` had no slice-owned operational adapter.
- Owning slice: `district-chat`.
- Contours: Admin chat search and Moderator report/case context.
- Touched layers: `district-chat` infrastructure/export plus focused security tests.
- Shared extraction: not added; reused the existing audited admin-only search foundation and moderation case-grant context boundary.

## Changes
- Added `createDistrictAdminChatSearchRepository` for district messages to feed the common `AdminChatSearchRepository` surface.
- Added `createDistrictModerationContextMessagesAdapter` so moderator reads remain bounded by report case grants.
- Exported the adapter functions from `backend/src/slices/district-chat/index.ts`.
- Added focused security coverage for admin-only district broad search, redaction/audit metadata, moderator broad-search denial, and case-grant-only district context retrieval.
- Fixed an existing security test wiring issue where the audit-failure adapter variables were referenced but not defined, preserving the audit-before-content assertion.

## Verification
- `npm run lint` passed.
- `npm run typecheck` passed.
- `npm test` passed.

## Notes
- No commit was created.
