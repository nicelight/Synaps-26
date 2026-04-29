---
task_id: TASK-MB-REVIEW
stage_id: S-05
reviewer: MBB compliance
status: final
---
# TASK-MB-REVIEW S-05 Final Report: MBB Compliance

## Scope
- Reviewed `.memory-bank/**` after PRD bootstrap for MBB compliance.
- Focus areas: frontmatter with `description`, folder routers for folders with more than 3 docs, annotated links, documentation coverage, forbidden copy-paste/pseudocode, and accidental `.tasks` leakage.
- Source rules: `.memory-bank/mbb/index.md`, `.memory-bank/spec-index.md`, `.memory-bank/index.md`, `.memory-bank/product.md`, `.memory-bank/requirements.md`.

## Findings

### P1: Normative coverage is incomplete for folders already advertised as source-of-truth domains
- Evidence: `.memory-bank/spec-index.md:35-39` links `contracts/`, `states/`, `runbooks/`, and `testing/index.md` as normative domains.
- Evidence: `.memory-bank/index.md:30-33` also exposes `contracts/`, `states/`, `runbooks/`, and `testing/index.md` as preferred documentation areas.
- Evidence: `.memory-bank/contracts/`, `.memory-bank/states/`, and `.memory-bank/runbooks/` currently contain `0` docs.
- Impact: agents are routed to normative boundary/state/runbook locations that have no index, placeholder, or `not used` statement. This violates the documented expectation in `.memory-bank/spec-index.md:17` and weakens doc coverage after PRD bootstrap.
- Required fix: add minimal `index.md` routers/placeholders for these folders, or explicitly mark each domain as `not used` until populated. Prefer adding concise routers with current status and links back to `spec-index.md`.

### P1: Canonical architecture source required by AGENTS is missing and only partially compensated in Memory Bank
- Evidence: `doc/ARCHITECTURE.md` is absent from the workspace.
- Evidence: `.memory-bank/spec-index.md:44` explicitly notes the absence and says to use PRD section 14 and BRIEF architectural foundation as draft guidance.
- Impact: this is not a frontmatter/router failure, but it is a documentation coverage gap for the architecture source that AGENTS treats as canonical. Current compensation is a note, not a replacement architecture router or Memory Bank architecture baseline.
- Required fix: create `doc/ARCHITECTURE.md` or add a minimal `.memory-bank/architecture/index.md`/baseline architecture doc that routes to the temporary sources and clearly states status until canonical architecture exists.

### P2: Several links are not annotated in MBB format
- MBB rule: `.memory-bank/mbb/index.md:15` requires annotated links in the form `[.memory-bank/path](rel-path): short description`.
- Evidence: `.memory-bank/glossary.md:8` uses `- Canonical MVP glossary: [doc/GLOSSARY.md](../doc/GLOSSARY.md).` instead of link-first annotated format.
- Evidence: `.memory-bank/requirements.md:14` uses an inline link to `.protocols/PRD-BOOTSTRAP/decision-log.md` without `: description` after the link.
- Evidence: epic feature lists contain bare links without annotations:
  - `.memory-bank/epics/EP-001-foundation-map-presence.md:28-31`
  - `.memory-bank/epics/EP-002-local-communication.md:25-27`
  - `.memory-bank/epics/EP-003-social-graph.md:24`
  - `.memory-bank/epics/EP-004-families-governance.md:26-28`
  - `.memory-bank/epics/EP-005-operations-realtime-extensions.md:26-30`
- Impact: navigation is still usable, but it is not MBB-compliant and makes links less self-describing for fresh-context agents.
- Required fix: rewrite these links as annotated bullets, e.g. `[.memory-bank/features/FT-001-account-and-character-onboarding.md](../features/FT-001-account-and-character-onboarding.md): onboarding, Account/Character split and geo consent.`

## Checks Passed
- Frontmatter: `64` markdown files under `.memory-bank/**`; `0` missing frontmatter `description`.
- Folder routers: no folder with more than `3` markdown docs is missing `index.md`; root, `commands/`, `epics/`, and `features/` have routers.
- Document size: no `.memory-bank/**/*.md` file exceeds the MBB approximate `500` line limit.
- Forbidden pseudocode/copy-paste: no blocking implementation pseudocode or copied implementation details found. Shell command snippets in command/workflow docs are procedural usage examples, not implementation pseudocode.
- `.tasks` leakage: references to `.tasks/` are limited to command/workflow/testing instructions about where operational artifacts belong. No task report content appears copied into Memory Bank.

## Non-Blocking Notes
- `.memory-bank/testing/index.md:46,50` references `.tasks/TASK-XXX/` without backticks on line 46, but this is an allowed necessary link/reference pattern for evidence storage, not leakage.
- Empty folders such as `architecture/`, `guides/`, `contracts/`, `states/`, and `runbooks/` do not violate the `>3 docs requires index.md` router rule by count. The issue is coverage/routing consistency because some of them are advertised as normative destinations.
- `.memory-bank/skills/index.md` says only `cold-start` is installed, while the workspace exposes many project skills. This may be stale navigation, but it was not treated as blocking for MBB compliance because the review scope is post-PRD bootstrap documentation structure.

## Recommended Fix List
- Add minimal routers/placeholders for `.memory-bank/contracts/index.md`, `.memory-bank/states/index.md`, and `.memory-bank/runbooks/index.md`.
- Add or route the missing architecture source: preferably `doc/ARCHITECTURE.md`; minimally `.memory-bank/architecture/index.md` with temporary PRD/BRIEF pointers and explicit draft status.
- Annotate the unannotated links in `glossary.md`, `requirements.md`, and all epic feature lists.
- Re-run the same checks after fixes.

VERDICT: REJECT
