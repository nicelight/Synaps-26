---
description: Loaded context for TASK-W0-006 admin chat access and search spec.
status: active
---
# TASK-W0-006 Context

## Task
- TASK-ID: TASK-W0-006
- Title: Admin Chat Access And Search Spec
- Type: docs/spec task, no runtime code.
- Backlog source: `.memory-bank/tasks/backlog.md`.

## Loaded Sources
- `AGENTS.md`: spec-first, docs-first, UTF-8, no commits without explicit request.
- `.memory-bank/commands/execute.md`: protocol files, backlog status transitions, gates, MB sync.
- `.memory-bank/mbb/index.md`: Memory Bank rules and required frontmatter.
- `.memory-bank/spec-index.md`: normative routing.
- `.memory-bank/index.md`: Memory Bank navigation.
- `.memory-bank/product.md`: privacy is product-level; backend owns access rules.
- `.memory-bank/requirements.md`: REQ-010, REQ-017, REQ-018, REQ-026, REQ-027.
- `doc/ARCHITECTURE.md`: Moderator/Admin contours, privacy defaults, open decision for chat access.
- `.memory-bank/contracts/security-and-platform.md`: current case-bound default and broad search blocker.
- `.memory-bank/features/FT-005-glade-chat.md`: glade admin search dependency.
- `.memory-bank/features/FT-006-whisper-chat.md`: participant-only whisper and moderator audit.
- `.memory-bank/features/FT-011-congress-chat.md`: member-only congress and operational access dependency.
- `.memory-bank/features/FT-012-moderation-and-safety.md`: reports, case context, audit.
- `.memory-bank/features/FT-013-admin-geo-and-roles.md`: admin RBAC and chat search condition.
- `.memory-bank/runbooks/moderation-case-access.md`: existing minimal runbook.
- `.memory-bank/testing/index.md` and `.memory-bank/testing/feature-gates.md`: deterministic gates and evidence location.
- `.protocols/AUTONOMOUS-RUN/status.md`: current queue/gates baseline.

## Ricker Inputs / Fallback
- Rich task fields found: `Touched files`, `Tests`, `Verify`, `Docs` on task card.
- No separate implementation plan existed for this W0 docs task.
- Fallback used: feature docs plus requirements, architecture, security contract, runbook and testing docs.

## Scope Decision
- Owning capability: security/platform contract across `moderation-and-safety` and `admin-geo-and-roles` operational contours.
- Owning contours: Moderator Contour and Admin Contour.
- Touched layers: durable specs/runbooks/protocols only.
- Shared extraction: not applicable; no runtime/shared code is changed.
