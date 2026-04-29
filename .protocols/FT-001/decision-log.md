---
description: Decision log for FT-001 decomposition.
status: active
---
# FT-001 Decision Log

- Decision: Onboarding owns Account/Character, geo consent, profile locks and initial `wanderer/provisional` state.
- Decision: `/characters/me/status` after onboarding is not owned by FT-001; it is decomposed under FT-003.
- Decision: ADR-004 approves a cookie-first Telegram WebView session path and blocks `localStorage` bearer tokens for MVP.
- Decision: `TASK-W0-010` implements `/auth/telegram` and HTTP-only `Secure; SameSite=None` session cookies as the working default now; separate Telegram WebView evidence is no longer an implementation blocker.
- Gate: target deployment still needs cookie round-trip evidence before production readiness is claimed; if cookies fail in the target WebView, stop for replacement ADR before any bearer-token fallback.
