---
description: Red-verification report for TASK-FT002-001 Location Decision And Settings Domain.
status: final
---
# TASK-FT002-001 Red Verification Report

## Semantic Verdict
- SEMANTIC_VERDICT: semantic-fail.

## Top Substance Findings
- `backend/src/slices/map-presence/domain/location-decision.ts:55-59` invents default product thresholds for freshness (`30_000 ms`), accuracy (`50 m`) and impossible speed (`60 m/s`). The loaded specs require server-side freshness, accuracy and maximum-speed validation, but do not define these values. Encoding them as exported defaults turns an unspecified policy choice into durable product behavior and can silently authorize or deny exact actions inconsistently with future/privacy/security decisions.
- `backend/src/slices/map-presence/domain/location-decision.ts:88-100` makes any `previous.locationState === "suspicious"` force the next report to remain suspicious even when the new report is fresh, accurate and speed-valid. Specs say `stale` blocks exact actions until forced refresh succeeds and suspicious reports cannot authorize precise actions, but they do not define permanent suspicious stickiness. This can make recovery impossible through normal clean reports unless callers omit/alter previous state, which is a semantic authorization leak in the opposite direction: exact actions may remain denied for reasons unrelated to current verified evidence.
- `backend/src/slices/map-presence/domain/location-decision.ts:95-100` updates `displayLocation` for stale reports as well as suspicious reports. The specs explicitly allow suspicious location to update soft display, but only state that stale reports block exact actions. Showing a stale reported point as current display position is a product/privacy ambiguity that should be specified before becoming default behavior.

## Hidden Assumptions
- The implementation assumes `30 sec`, `50 m` and `60 m/s` are globally correct MVP thresholds.
- The implementation assumes a suspicious prior state should taint the next report independent of the next report's own freshness, accuracy and movement evidence.
- The implementation assumes stale report coordinates are safe for soft map display.

## Cross-Boundary Impact
- Later viewport, SSE and map marker tasks may consume `displayLocation` and propagate stale/suspicious positions as map truth unless they add compensating rules.
- Exact-action features in district/glade/friendship/family/mini-game flows can inherit the sticky suspicious denial and become hard to recover from without a separate trust-state workflow.

## Architectural Concerns
- Slice boundary placement is otherwise correct: `map-presence` domain/application only, no shared extraction and no API/UI/persistence scope creep.
- The issue is semantic policy drift inside the owning slice, not architectural layering drift.

## State/Data Consistency Concerns
- `LocationState` names match the state baseline: `clean|suspicious|stale|denied`.
- Trust/anomaly semantics are under-specified: `previous_suspicious` behaves like a trust-state transition without anomaly evidence, expiry, review or recovery rules.

## Operational Concerns
- No persistence/API/logging/event payload was added, so no direct privacy leak was observed in this task.
- Future persistence of these decisions would preserve invented thresholds and sticky suspicious state unless corrected first.

## Future Maintenance Cost
- Tests currently lock in the invented thresholds and sticky behavior indirectly, making later spec correction look like a regression.
- Downstream teams may build compensating workarounds instead of using a single approved location policy.

## How This Could Still Be Wrong
- If a separate approved policy document defines `30 sec`, `50 m`, `60 m/s`, stale display updates and sticky suspicious recovery, this verdict should be downgraded. I did not find those values or recovery semantics in the requested specs/contracts.

## Counterproposal / Escalation Path
- Block completion until Memory Bank defines the MVP location decision policy: freshness, accuracy, maximum speed, stale display behavior and suspicious recovery/forced-refresh semantics.
- Then update `defaultLocationDecisionPolicy` and tests to match the approved policy, or remove exported defaults and require callers/tests to pass an explicit policy until the product contract is closed.
