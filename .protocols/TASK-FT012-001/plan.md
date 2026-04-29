---
description: Execution plan for TASK-FT012-001.
status: final
---
# TASK-FT012-001 Plan

## Plan
1. Implement local moderation domain records/invariants for reports, blocks and bounded grants.
2. Add application commands with `operation_id` idempotency, safe outbox drafts and audit drafts.
3. Add minimal presentation handlers and frontend presentation contract without broad chat search or break-glass UI.
4. Add migration and tests for domain, application, event/security contracts, presentation and UI contract.
5. Run quality gates and synchronize Memory Bank/backlog/protocol artifacts.
