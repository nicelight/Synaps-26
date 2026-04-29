---
description: EP-001 Foundation: onboarding, statuses, map presence, geo zones and spots.
status: draft
source_of_truth:
  - doc/PRD.md
  - doc/BRIEF.md
  - doc/EndpointMap.md
---
# EP-001 Foundation Map Presence

## Value
Дать пользователю короткий обязательный вход в мир и сразу показать живую карту района: людей, статусные бимы, статусы, социальные споты и мусорники.

## Success Metrics
- Новый пользователь проходит onboarding без ручной помощи.
- На первом экране отображается карта, а не чат или профиль.
- Viewport показывает не более `30` персонажей и использует backend-authoritative rules.
- Пользователь понимает статус, пол и базовый social context по биму и тексту.

## Acceptance Criteria
- Account and Character are separate from first login.
- Geo consent and starting status are mandatory for completed onboarding.
- Map uses `display_location` for rendering and `verified_location` for exact actions.
- Glade is not stored as `GeoZone`; districts and spots are stored as `GeoZone`.
- Only active `social` and `trash` spots are visible to normal users in MVP.

## Features
- [.memory-bank/features/FT-001-account-and-character-onboarding.md](../features/FT-001-account-and-character-onboarding.md): onboarding, Account/Character split, geo consent and starting status.
- [.memory-bank/features/FT-002-map-presence.md](../features/FT-002-map-presence.md): map beams, nearby characters, location settings and geo validation.
- [.memory-bank/features/FT-003-status-selection.md](../features/FT-003-status-selection.md): preset and custom status rules.
- [.memory-bank/features/FT-004-geo-zones-and-spots.md](../features/FT-004-geo-zones-and-spots.md): districts, spots and GeoZone foundation.

## Constraints / Invariants
- Backend owns all geo rules.
- Sensitive location data must not be logged.
- `operation_id` is required for important mutations.
