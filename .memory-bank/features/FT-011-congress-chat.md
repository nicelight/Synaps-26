---
description: FT-011 Family congress chat for active family members.
status: draft
epic: EP-004
source_of_truth:
  - doc/PRD.md
  - doc/EndpointMap.md
---
# FT-011 Congress Chat

## Use Cases
- Active family elder reads and writes congress messages.
- Admin can search/read retained congress history through approved admin chat search; moderator access is allowed only through report/case grant or break-glass.
- User can use congress alongside district and local chat modes.

## Acceptance Criteria
- Only active family elders can access congress.
- User without family has no congress access.
- User keeps congress access only while family membership and elder status are active.
- Congress history is retained.

## Edge Cases & Failure Modes
- Member leaves family or loses active elder status: congress access is revoked.
- Admin/moderator access must follow the confirmed operational chat-access rules: admin search/read with allowlisted reason/query/context/redaction/audit, moderator read only via report/case grant.

## Verification Targets
- Endpoint map: `/families/{family_id}/congress/messages`.
- Errors: `CONGRESS_ACCESS_DENIED`, `FAMILY_MEMBERSHIP_REQUIRED`.

## Test Strategy Pointers
- Integration tests for membership-based chat access.
- Security tests for non-member denial.
