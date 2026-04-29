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
- Admin/moderator access to congress history is not a direct user-flow guarantee; it is allowed only through the unresolved operational chat-access spec.
- User can use congress alongside district and local chat modes.

## Acceptance Criteria
- Only active family elders can access congress.
- User without family has no congress access.
- User keeps congress access only while family membership and elder status are active.
- Congress history is retained.

## Edge Cases & Failure Modes
- Member leaves family or loses active elder status: congress access is revoked.
- Admin/moderator access must follow the confirmed operational chat-access rules before implementation.

## Verification Targets
- Endpoint map: `/families/{family_id}/congress/messages`.
- Errors: `CONGRESS_ACCESS_DENIED`, `FAMILY_MEMBERSHIP_REQUIRED`.

## Test Strategy Pointers
- Integration tests for membership-based chat access.
- Security tests for non-member denial.
