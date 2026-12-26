---
description: "EP-001 Foundation: onboarding, statuses, map presence, geo zones and spots."
status: draft
source_of_truth:
  - .memory-bank/prd.md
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

## Constraints / Invariants
- Backend owns all geo rules.
- Sensitive location data must not be logged.
- `operation_id` is required for important mutations.
