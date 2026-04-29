# TASK-MB-REVIEW S-05-R2 Final Report Docs 01

## Scope
- Fresh-context re-review after fixes.
- Focus: MBB compliance for frontmatter descriptions, routers for advertised folders, annotated links, canonical architecture source and accidental task report leakage.

## Evidence
- Loaded `.memory-bank/mbb/index.md`: MBB hard rules require `description:` frontmatter, routers for folders with more than 3 docs, annotated links and MB-SYNC discipline.
- Loaded `.memory-bank/spec-index.md`: confirms normative routing and `doc/ARCHITECTURE.md` as canonical architecture source.
- Loaded `doc/ARCHITECTURE.md`: canonical MVP architecture source for contours, slices, layers and shared-boundary rules.
- Enumerated `.memory-bank/**/*.md`: 69 Markdown files.
- Automated frontmatter check: 69/69 Markdown files have frontmatter with `description:`.
- Automated router check for folders with more than 3 direct Markdown docs: no violations.
- Automated annotated-link check: 0 unannotated Markdown link lines detected.
- Searched `.memory-bank/**/*.md` for `.tasks/`, `TASK-MB-REVIEW`, `final-report-*` references.

## Findings

### P1: Advertised `guides/` folder has no router
- Location: `.memory-bank/index.md:21`
- Evidence: root index advertises `[.memory-bank/guides/](guides/): Valid HOW docs...`, but `.memory-bank/guides/` is empty and has no `index.md`.
- Why it matters: the user-requested focus explicitly includes routers for advertised folders. Even though MBB only strictly requires `index.md` for folders with more than 3 docs, advertising a folder as a navigable Memory Bank area without a router creates a dead/stale navigation surface.
- Required fix: either add `.memory-bank/guides/index.md` with frontmatter and current status, or remove/defer the folder link until there is a router.

### P1: Advertised `adrs/` folder has no router
- Location: `.memory-bank/index.md:22`
- Evidence: root index advertises `[.memory-bank/adrs/](adrs/): ADR решения.`, while `.memory-bank/adrs/` contains `ADR-000-template.md` but no `index.md`.
- Why it matters: ADRs are a canonical navigation surface for architecture decisions. A folder-level link should route readers to active ADRs/templates/status, not only to a raw directory listing.
- Required fix: add `.memory-bank/adrs/index.md` with frontmatter and an annotated link to `ADR-000-template.md`, or change root navigation to link directly to the template with annotation.

## Checks Passed
- Frontmatter descriptions: PASS. All 69 `.memory-bank/**/*.md` files have `description:` in frontmatter.
- Folder `>3 docs` router rule: PASS. No folder with more than 3 direct Markdown files is missing `index.md`.
- Annotated links: PASS. No Markdown link lines were detected without `: description` annotation.
- Canonical architecture source: PASS. `.memory-bank/spec-index.md:25`, `.memory-bank/spec-index.md:47`, `.memory-bank/index.md:20` and `.memory-bank/architecture/index.md:7` consistently identify `doc/ARCHITECTURE.md` as the canonical architecture source.
- Task report leakage: PASS with note. `.tasks/` and `final-report-*` references inside `.memory-bank` are operational command/evidence templates, not copied task report contents. No accidental S-05-R2 or prior report body leakage was found in `.memory-bank`.

## Decision
- The fixes resolved the previous high-risk MBB gaps around frontmatter coverage, annotated links and canonical architecture routing.
- The remaining advertised-folder router gaps are still blocking for this re-review scope because the prompt explicitly asks to focus on routers for advertised folders.

VERDICT: REJECT
