---
description: Verification evidence for TASK-W0-006 admin chat access and search spec.
status: draft
---
# TASK-W0-006 Verification

## Checklist
- Scope defined: PASS. Approved scopes are report case context, compliance/export case and break-glass; broad browsing is denied.
- Retention defined: PASS. Glade/district/congress text `365 days`, whisper text `90 days`, media body `5 minutes`, holds separated from user-visible deletion.
- Redaction defined: PASS. Result DTOs exclude raw exact location, Telegram auth data, secrets, unrelated account data and expired media bodies.
- Audit defined: PASS. Grant creation, query execution, content view/export and break-glass review require audit events.
- Case grants defined: PASS. Grants require actor, role, reason, case/report id, bounded scope, time window, expiry and redaction profile.
- Break-glass defined: PASS. Super-admin only, max `4 hours`, bounded scope, pre-access audit and second super-admin review within `24 hours`.
- `/admin/chat-search` broad access decision explicit: PASS. Broad full-history search remains blocked; only case-scoped endpoint may proceed.

## Commands
- `npm run lint`: PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS; smoke/DB tests 9/9 plus unit/integration/e2e harness tests 1/1 each.
- Changed docs BOM check: PASS.

## Verdict
- PASS.
